import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { WorkOrderStatus } from '@ssm/shared-types';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module';

describe('Security & Authorization (M8.5)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let adminToken: string;
  let managerToken: string;
  let tech1Token: string;
  let requesterToken: string;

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

    [adminToken, managerToken, tech1Token, requesterToken] = await Promise.all([
      loginAs('admin@primateknik.demo'),
      loginAs('pic@primateknik.demo'),
      loginAs('tech1@primateknik.demo'),
      loginAs('requester@primateknik.demo'),
    ]);
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects missing, malformed, and tampered JWT tokens with 401', async () => {
    for (const path of [
      '/api/v1/auth/me',
      '/api/v1/work-orders',
      '/api/v1/dashboard/summary',
      '/api/v1/reports/work-orders/export?format=csv',
    ]) {
      await request(app.getHttpServer()).get(path).expect(401);
      await request(app.getHttpServer())
        .get(path)
        .set('Authorization', 'Bearer invalid.tampered.jwt')
        .expect(401);
    }
  });

  it('enforces RBAC & IDOR boundaries across roles and resources', async () => {
    const [categories, techUsers] = await Promise.all([
      dataSource.query(`SELECT uuid FROM categories WHERE is_active = true LIMIT 1`),
      dataSource.query(`SELECT uuid FROM users WHERE email = 'tech1@primateknik.demo' LIMIT 1`),
    ]);
    const categoryUuid = categories[0].uuid as string;
    const tech1Uuid = techUsers[0].uuid as string;

    const adminCreated = await request(app.getHttpServer())
      .post('/api/v1/work-orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        subject: 'M8.5 IDOR Guard Target',
        description: 'Owned by admin, not requester.',
        categoryUuid,
      })
      .expect(201);
    const woUuid = adminCreated.body.uuid as string;

    await request(app.getHttpServer())
      .get(`/api/v1/work-orders/${woUuid}`)
      .set('Authorization', `Bearer ${requesterToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/assign`)
      .set('Authorization', `Bearer ${requesterToken}`)
      .send({ assigneeUuid: tech1Uuid })
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/transitions`)
      .set('Authorization', `Bearer ${tech1Token}`)
      .send({ status: WorkOrderStatus.IN_PROGRESS })
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        name: 'Escalation Probe',
        email: 'probe@primateknik.demo',
        password: 'DemoPassword123!',
        role: 'ADMIN',
      })
      .expect(403);

    await request(app.getHttpServer())
      .post('/api/v1/assets')
      .set('Authorization', `Bearer ${tech1Token}`)
      .send({
        assetCode: 'PROBE-01',
        name: 'Probe Asset',
        location: 'Lab',
      })
      .expect(403);

    await dataSource.query(`DELETE FROM work_orders WHERE uuid = $1`, [woUuid]);
  });

  it('rejects mass assignment and invalid sortBy allowlists, and clamps scope-widening filters', async () => {
    const [categories, adminSummary, techUsers] = await Promise.all([
      dataSource.query(`SELECT uuid FROM categories WHERE is_active = true LIMIT 1`),
      request(app.getHttpServer())
        .get('/api/v1/dashboard/summary')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200),
      dataSource.query(`SELECT uuid FROM users WHERE email = 'tech1@primateknik.demo' LIMIT 1`),
    ]);

    await request(app.getHttpServer())
      .post('/api/v1/work-orders')
      .set('Authorization', `Bearer ${requesterToken}`)
      .send({
        subject: 'Mass Assignment Probe',
        description: 'Should be rejected by ValidationPipe',
        categoryUuid: categories[0].uuid,
        status: WorkOrderStatus.RESOLVED,
      })
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/v1/reports/work-orders?sortBy=id;DROP TABLE work_orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(400);

    await request(app.getHttpServer())
      .get(`/api/v1/work-orders?search=${encodeURIComponent("' OR '1'='1")}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const reqWidened = await request(app.getHttpServer())
      .get(`/api/v1/dashboard/summary?technicianUuid=${techUsers[0].uuid}`)
      .set('Authorization', `Bearer ${requesterToken}`)
      .expect(200);

    expect(reqWidened.body.kpis.total).toBeLessThanOrEqual(
      adminSummary.body.kpis.total,
    );
  });

  it('never leaks passwordHash/tokenVersion and neutralizes CSV formula injection', async () => {
    const [meRes, usersRes, categories] = await Promise.all([
      request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200),
      request(app.getHttpServer())
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200),
      dataSource.query(`SELECT uuid FROM categories WHERE is_active = true LIMIT 1`),
    ]);

    expect(meRes.body.passwordHash).toBeUndefined();
    expect(meRes.body.password).toBeUndefined();
    expect(meRes.body.tokenVersion).toBeUndefined();
    expect(usersRes.body.data[0].passwordHash).toBeUndefined();

    const formulaWo = await request(app.getHttpServer())
      .post('/api/v1/work-orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        subject: '=CMD("calc")',
        description: 'CSV formula injection probe',
        categoryUuid: categories[0].uuid,
      })
      .expect(201);

    const csvRes = await request(app.getHttpServer())
      .get('/api/v1/reports/work-orders/export?format=csv')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(csvRes.text).toContain('"\'=CMD(""calc"")"');

    await dataSource.query(`DELETE FROM work_orders WHERE uuid = $1`, [
      formulaWo.body.uuid,
    ]);
  });
});
