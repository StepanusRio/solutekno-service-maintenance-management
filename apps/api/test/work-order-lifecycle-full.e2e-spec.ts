import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ActivityType, WorkOrderStatus } from '@ssm/shared-types';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module';

describe('Full Multi-Role Work Order Lifecycle (M8.3)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let requesterToken: string;
  let managerToken: string;
  let tech1Token: string;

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
    dataSource = app.get(DataSource);

    const loginAs = async (email: string) => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email, password: 'DemoPassword123!' })
        .expect(200);
      return res.body.accessToken as string;
    };

    [requesterToken, managerToken, tech1Token] = await Promise.all([
      loginAs('requester@primateknik.demo'),
      loginAs('pic@primateknik.demo'),
      loginAs('tech1@primateknik.demo'),
    ]);
  });

  afterAll(async () => {
    await app.close();
  });

  it('executes Requester -> Manager -> Technician -> Manager CLOSED journey with audit trail', async () => {
    const [categories, techs] = await Promise.all([
      dataSource.query(`SELECT uuid FROM categories WHERE is_active = true LIMIT 1`),
      dataSource.query(`SELECT uuid FROM users WHERE email = 'tech1@primateknik.demo' LIMIT 1`),
    ]);

    const categoryUuid = categories[0].uuid as string;
    const tech1Uuid = techs[0].uuid as string;

    const createdRes = await request(app.getHttpServer())
      .post('/api/v1/work-orders')
      .set('Authorization', `Bearer ${requesterToken}`)
      .send({
        subject: 'M8.3 Full Lifecycle Pump Check',
        description: 'End-to-end QA lifecycle test ticket.',
        categoryUuid,
      })
      .expect(201);

    const woUuid = createdRes.body.uuid as string;
    expect(createdRes.body.status).toBe(WorkOrderStatus.OPEN);

    const assignedRes = await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/assign`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ assigneeUuid: tech1Uuid, note: 'Dispatching tech1' })
      .expect(200);
    expect(assignedRes.body.status).toBe(WorkOrderStatus.ASSIGNED);

    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/transitions`)
      .set('Authorization', `Bearer ${tech1Token}`)
      .send({ status: WorkOrderStatus.IN_PROGRESS })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/transitions`)
      .set('Authorization', `Bearer ${tech1Token}`)
      .send({ status: WorkOrderStatus.ON_HOLD, reason: 'Waiting spare seal' })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/transitions`)
      .set('Authorization', `Bearer ${tech1Token}`)
      .send({ status: WorkOrderStatus.IN_PROGRESS })
      .expect(200);

    const resolvedRes = await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/transitions`)
      .set('Authorization', `Bearer ${tech1Token}`)
      .send({
        status: WorkOrderStatus.RESOLVED,
        resolutionSummary: 'Replaced mechanical seal and tested pressure.',
      })
      .expect(200);
    expect(resolvedRes.body.status).toBe(WorkOrderStatus.RESOLVED);
    expect(resolvedRes.body.resolvedAt).toBeTruthy();

    const closedRes = await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/transitions`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: WorkOrderStatus.CLOSED })
      .expect(200);
    expect(closedRes.body.status).toBe(WorkOrderStatus.CLOSED);
    expect(closedRes.body.closedAt).toBeTruthy();

    const activitiesRes = await request(app.getHttpServer())
      .get(`/api/v1/work-orders/${woUuid}/activities`)
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(200);

    const types = (activitiesRes.body as Array<{ activityType: ActivityType }>).map(
      (a) => a.activityType,
    );
    expect(types).toContain(ActivityType.CREATED);
    expect(types).toContain(ActivityType.ASSIGNED);
    expect(types).toContain(ActivityType.STATUS_CHANGED);
    expect(types).toContain(ActivityType.RESOLVED);
    expect(types).toContain(ActivityType.CLOSED);

    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/transitions`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ status: WorkOrderStatus.OPEN })
      .expect(400);

    await dataSource.query(`DELETE FROM work_orders WHERE uuid = $1`, [woUuid]);
  });

  it('handles 401 unauthenticated, 404 not found, and 409 duplicate assetCode', async () => {
    await request(app.getHttpServer()).get('/api/v1/work-orders').expect(401);

    await request(app.getHttpServer())
      .get('/api/v1/work-orders/00000000-0000-4000-8000-000000000000')
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(404);

    const [existingAsset] = await dataSource.query(
      `SELECT asset_code FROM assets LIMIT 1`,
    );
    await request(app.getHttpServer())
      .post('/api/v1/assets')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        assetCode: existingAsset.asset_code,
        name: 'Duplicate Asset Probe',
        location: 'Test Bay',
      })
      .expect(409);
  });
});
