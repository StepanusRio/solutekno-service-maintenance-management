import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  ActivityType,
  WorkOrderPriority,
  WorkOrderStatus,
} from '@ssm/shared-types';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from './../src/app.module';

describe('Work Orders Workflow (e2e)', () => {
  let app: INestApplication;
  let adminToken: string;
  let picToken: string;
  let tech1Token: string;
  let tech2Token: string;
  let requesterToken: string;
  let categoryUuid: string;
  let assetUuid: string;
  let tech1Uuid: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();

    const loginAs = async (email: string) => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email, password: 'DemoPassword123!' })
        .expect(200);
      return res.body.accessToken as string;
    };

    [adminToken, picToken, tech1Token, tech2Token, requesterToken] =
      await Promise.all([
        loginAs('admin@primateknik.demo'),
        loginAs('pic@primateknik.demo'),
        loginAs('tech1@primateknik.demo'),
        loginAs('tech2@primateknik.demo'),
        loginAs('requester@primateknik.demo'),
      ]);

    const [catRes, assetRes, techRes] = await Promise.all([
      request(app.getHttpServer())
        .get('/api/v1/categories?search=HVAC')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200),
      request(app.getHttpServer())
        .get('/api/v1/assets?search=AST-HVAC-001')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200),
      request(app.getHttpServer())
        .get('/api/v1/users?search=tech1@primateknik.demo')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200),
    ]);

    categoryUuid = catRes.body.data[0].uuid;
    assetUuid = assetRes.body.data[0].uuid;
    tech1Uuid = techRes.body.data[0].uuid;
  });

  afterAll(async () => {
    await app.close();
  });

  it('completes full Requester -> PIC -> Technician -> PIC Close workflow with atomic activities', async () => {
    const pastDue = new Date(Date.now() - 3600_000).toISOString();

    // 1. Requester creates work order
    const created = await request(app.getHttpServer())
      .post('/api/v1/work-orders')
      .set('Authorization', `Bearer ${requesterToken}`)
      .send({
        subject: 'E2E Chiller pressure drop',
        description: 'Chiller gauge reads below threshold.',
        categoryUuid,
        assetUuid,
        priority: WorkOrderPriority.MEDIUM,
        dueDate: pastDue,
      })
      .expect(201);

    const woUuid = created.body.uuid as string;
    expect(created.body.workOrderNumber).toMatch(/^WO-\d{4}-\d{6}$/);
    expect(created.body.status).toBe(WorkOrderStatus.OPEN);
    expect(created.body.isOverdue).toBe(true);

    // 2. Requester cannot assign
    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/assign`)
      .set('Authorization', `Bearer ${requesterToken}`)
      .send({ assigneeUuid: tech1Uuid })
      .expect(403);

    // 3. PIC updates priority and assigns tech1
    await request(app.getHttpServer())
      .patch(`/api/v1/work-orders/${woUuid}`)
      .set('Authorization', `Bearer ${picToken}`)
      .send({ priority: WorkOrderPriority.HIGH })
      .expect(200);

    const assigned = await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/assign`)
      .set('Authorization', `Bearer ${picToken}`)
      .send({ assigneeUuid: tech1Uuid, note: 'Dispatching HVAC tech' })
      .expect(200);
    expect(assigned.body.status).toBe(WorkOrderStatus.ASSIGNED);
    expect(assigned.body.assignee.uuid).toBe(tech1Uuid);

    // 4. Unassigned tech2 cannot access or transition
    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/transitions`)
      .set('Authorization', `Bearer ${tech2Token}`)
      .send({ status: WorkOrderStatus.IN_PROGRESS })
      .expect(403);

    // 5. tech1 progresses ASSIGNED -> IN_PROGRESS -> ON_HOLD -> IN_PROGRESS
    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/transitions`)
      .set('Authorization', `Bearer ${tech1Token}`)
      .send({ status: WorkOrderStatus.IN_PROGRESS })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/transitions`)
      .set('Authorization', `Bearer ${tech1Token}`)
      .send({ status: WorkOrderStatus.ON_HOLD })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/activities`)
      .set('Authorization', `Bearer ${tech1Token}`)
      .send({ description: 'Waiting for replacement pressure sensor.' })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/transitions`)
      .set('Authorization', `Bearer ${tech1Token}`)
      .send({ status: WorkOrderStatus.IN_PROGRESS })
      .expect(200);

    // 6. RESOLVED without resolutionSummary is rejected (400)
    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/transitions`)
      .set('Authorization', `Bearer ${tech1Token}`)
      .send({ status: WorkOrderStatus.RESOLVED })
      .expect(400);

    // 7. RESOLVED with resolutionSummary succeeds
    const resolved = await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/transitions`)
      .set('Authorization', `Bearer ${tech1Token}`)
      .send({
        status: WorkOrderStatus.RESOLVED,
        resolutionSummary: 'Replaced sensor and stabilized pressure.',
      })
      .expect(200);
    expect(resolved.body.status).toBe(WorkOrderStatus.RESOLVED);
    expect(resolved.body.resolvedAt).toBeTruthy();
    expect(resolved.body.isOverdue).toBe(false);

    // 8. Technician cannot CLOSE
    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/transitions`)
      .set('Authorization', `Bearer ${tech1Token}`)
      .send({ status: WorkOrderStatus.CLOSED })
      .expect(403);

    // 9. PIC closes work order
    const closed = await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/transitions`)
      .set('Authorization', `Bearer ${picToken}`)
      .send({ status: WorkOrderStatus.CLOSED })
      .expect(200);
    expect(closed.body.status).toBe(WorkOrderStatus.CLOSED);
    expect(closed.body.closedAt).toBeTruthy();

    // 10. Activity timeline has full ordered audit trail
    const activitiesRes = await request(app.getHttpServer())
      .get(`/api/v1/work-orders/${woUuid}/activities`)
      .set('Authorization', `Bearer ${requesterToken}`)
      .expect(200);
    const types = (activitiesRes.body as Array<{ activityType: ActivityType }>).map(
      (a) => a.activityType,
    );
    expect(types).toContain(ActivityType.CREATED);
    expect(types).toContain(ActivityType.PRIORITY_CHANGED);
    expect(types).toContain(ActivityType.ASSIGNED);
    expect(types).toContain(ActivityType.NOTE_ADDED);
    expect(types).toContain(ActivityType.RESOLVED);
    expect(types).toContain(ActivityType.CLOSED);
  });

  it('requires cancellation reason and blocks transitions from terminal CANCELLED state', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/v1/work-orders')
      .set('Authorization', `Bearer ${requesterToken}`)
      .send({
        subject: 'E2E Cancel test',
        description: 'Submitted by mistake',
        categoryUuid,
      })
      .expect(201);

    const woUuid = created.body.uuid as string;

    // Missing reason -> 400
    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/transitions`)
      .set('Authorization', `Bearer ${requesterToken}`)
      .send({ status: WorkOrderStatus.CANCELLED })
      .expect(400);

    // Valid cancel with reason -> 200
    const cancelled = await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/transitions`)
      .set('Authorization', `Bearer ${requesterToken}`)
      .send({
        status: WorkOrderStatus.CANCELLED,
        reason: 'Issue resolved automatically after reboot.',
      })
      .expect(200);
    expect(cancelled.body.status).toBe(WorkOrderStatus.CANCELLED);

    // Further transition from CANCELLED -> 400
    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/transitions`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: WorkOrderStatus.OPEN })
      .expect(400);
  });

  it('generates unique workOrderNumbers and prevents lost updates under concurrent requests', async () => {
    // 1. Concurrent creation generates distinct workOrderNumbers
    const [resA, resB] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/v1/work-orders')
        .set('Authorization', `Bearer ${requesterToken}`)
        .send({
          subject: 'Concurrent WO A',
          description: 'Testing sequence concurrency A',
          categoryUuid,
        }),
      request(app.getHttpServer())
        .post('/api/v1/work-orders')
        .set('Authorization', `Bearer ${requesterToken}`)
        .send({
          subject: 'Concurrent WO B',
          description: 'Testing sequence concurrency B',
          categoryUuid,
        }),
    ]);

    expect(resA.status).toBe(201);
    expect(resB.status).toBe(201);
    expect(resA.body.workOrderNumber).not.toBe(resB.body.workOrderNumber);

    // 2. Concurrent transitions on the same work order: exactly one succeeds, one fails 400
    const woUuid = resA.body.uuid as string;
    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/assign`)
      .set('Authorization', `Bearer ${picToken}`)
      .send({ assigneeUuid: tech1Uuid })
      .expect(200);

    const [tr1, tr2] = await Promise.all([
      request(app.getHttpServer())
        .post(`/api/v1/work-orders/${woUuid}/transitions`)
        .set('Authorization', `Bearer ${tech1Token}`)
        .send({ status: WorkOrderStatus.IN_PROGRESS }),
      request(app.getHttpServer())
        .post(`/api/v1/work-orders/${woUuid}/transitions`)
        .set('Authorization', `Bearer ${tech1Token}`)
        .send({ status: WorkOrderStatus.IN_PROGRESS }),
    ]);

    const statuses = [tr1.status, tr2.status].sort();
    expect(statuses).toEqual([200, 400]);
  });
});
