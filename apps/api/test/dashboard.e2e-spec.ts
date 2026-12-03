import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { WorkOrderStatus } from '@ssm/shared-types';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module';

describe('Dashboard & Reports M7 (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let adminToken: string;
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

    [adminToken, requesterToken] = await Promise.all([
      loginAs('admin@primateknik.demo'),
      loginAs('requester@primateknik.demo'),
    ]);
  });

  afterAll(async () => {
    await app.close();
  });

  it('reconciles GET /api/v1/dashboard/summary with independent SQL and role scope', async () => {
    const [adminRes, reqRes, dbRow] = await Promise.all([
      request(app.getHttpServer())
        .get('/api/v1/dashboard/summary')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200),
      request(app.getHttpServer())
        .get('/api/v1/dashboard/summary')
        .set('Authorization', `Bearer ${requesterToken}`)
        .expect(200),
      dataSource.query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE status = 'OPEN')::int AS open_count,
          COUNT(*) FILTER (WHERE status IN ('OPEN','ASSIGNED','IN_PROGRESS','ON_HOLD'))::int AS active_backlog,
          COUNT(*) FILTER (WHERE status = 'IN_PROGRESS')::int AS in_progress,
          COUNT(*) FILTER (WHERE status = 'RESOLVED')::int AS resolved,
          COUNT(*) FILTER (WHERE status = 'CLOSED')::int AS closed,
          COUNT(*) FILTER (WHERE status = 'CANCELLED')::int AS cancelled
        FROM work_orders
        WHERE deleted_at IS NULL
      `),
    ]);

    expect(adminRes.body.meta.timezone).toBe('Asia/Jakarta');
    expect(adminRes.body.kpis.total).toBe(dbRow[0].total);
    expect(adminRes.body.kpis.open).toBe(dbRow[0].open_count);
    expect(adminRes.body.kpis.activeBacklog).toBe(dbRow[0].active_backlog);
    expect(adminRes.body.kpis.inProgress).toBe(dbRow[0].in_progress);
    expect(adminRes.body.kpis.resolved).toBe(dbRow[0].resolved);
    expect(adminRes.body.kpis.closed).toBe(dbRow[0].closed);
    expect(adminRes.body.kpis.cancelled).toBe(dbRow[0].cancelled);
    expect(adminRes.body.kpis.total).toBeGreaterThanOrEqual(
      reqRes.body.kpis.total,
    );
    expect(adminRes.body.kpis.completionRate.denominator).toBe(dbRow[0].total);
    expect(adminRes.body.kpis.cancelledRate.numerator).toBe(dbRow[0].cancelled);
    expect(adminRes.body.kpis.cancelledRate.denominator).toBe(dbRow[0].total);
    expect(typeof adminRes.body.kpis.averageResponseTime.sampleCount).toBe(
      'number',
    );
    expect(typeof adminRes.body.kpis.averageResolutionTime.sampleCount).toBe(
      'number',
    );
  });

  it('rejects invalid date range with 400 Bad Request', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/dashboard/summary?startDate=2026-12-10&endDate=2026-12-01')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(400);
  });

  it('returns distribution, trends, backlog, team/tech performance, and asset analytics', async () => {
    const [distRes, trendsRes, backlogRes, terminalBacklogRes, teamRes, techRes, assetRes] =
      await Promise.all([
        request(app.getHttpServer())
          .get('/api/v1/dashboard/work-order-distribution')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200),
        request(app.getHttpServer())
          .get('/api/v1/dashboard/work-order-trends')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200),
        request(app.getHttpServer())
          .get('/api/v1/dashboard/backlog')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200),
        request(app.getHttpServer())
          .get(`/api/v1/dashboard/backlog?status=${WorkOrderStatus.RESOLVED}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200),
        request(app.getHttpServer())
          .get('/api/v1/dashboard/team-performance')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200),
        request(app.getHttpServer())
          .get('/api/v1/dashboard/technician-performance')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200),
        request(app.getHttpServer())
          .get('/api/v1/dashboard/asset-analytics')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200),
      ]);

    const statusSum = distRes.body.byStatus.reduce(
      (acc: number, item: { count: number }) => acc + item.count,
      0,
    );
    expect(statusSum).toBe(distRes.body.total);
    expect(['day', 'week', 'month']).toContain(trendsRes.body.interval);

    const agingSum = backlogRes.body.summary.byAgingBucket.reduce(
      (acc: number, item: { count: number }) => acc + item.count,
      0,
    );
    expect(agingSum).toBe(backlogRes.body.summary.totalActiveBacklog);
    expect(terminalBacklogRes.body.summary.totalActiveBacklog).toBe(0);
    expect(terminalBacklogRes.body.items.data).toHaveLength(0);

    expect(teamRes.body.attributionMode).toBe('resolved_snapshot');
    expect(techRes.body.attributionMode).toBe('resolved_snapshot');
    expect(typeof teamRes.body.legacyFallbackCount).toBe('number');
    expect(typeof techRes.body.legacyFallbackCount).toBe('number');

    const assetConditionSum = assetRes.body.byCondition.reduce(
      (acc: number, item: { count: number }) => acc + item.count,
      0,
    );
    expect(assetConditionSum).toBe(assetRes.body.totalAssets);
  });

  it('reconciles GET /api/v1/reports/work-orders and CSV export', async () => {
    const [reportRes, csvRes] = await Promise.all([
      request(app.getHttpServer())
        .get('/api/v1/reports/work-orders?limit=100')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200),
      request(app.getHttpServer())
        .get('/api/v1/reports/work-orders/export?format=csv')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200),
    ]);

    expect(csvRes.headers['content-type']).toContain('text/csv');
    const lines = csvRes.text.trim().split(/\r?\n/);
    expect(lines.length - 1).toBe(reportRes.body.report.meta.total);
  });

  it('preserves resolved_assignee_id snapshot across reassignment before and after RESOLVED', async () => {
    const [categories, users] = await Promise.all([
      dataSource.query(`SELECT uuid FROM categories WHERE is_active = true LIMIT 1`),
      dataSource.query(
        `SELECT uuid, email FROM users WHERE email IN ('tech1@primateknik.demo', 'tech2@primateknik.demo') ORDER BY email ASC`,
      ),
    ]);

    const categoryUuid = categories[0].uuid as string;
    const tech1Uuid = users[0].uuid as string;
    const tech2Uuid = users[1].uuid as string;

    const beforeRes = await request(app.getHttpServer())
      .get('/api/v1/dashboard/technician-performance')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const getResolvedCount = (body: { rows: Array<{ uuid: string | null; resolvedCount: number }> }, uuid: string) =>
      body.rows.find((r) => r.uuid === uuid)?.resolvedCount ?? 0;

    const tech1Before = getResolvedCount(beforeRes.body, tech1Uuid);
    const tech2Before = getResolvedCount(beforeRes.body, tech2Uuid);

    const created = await request(app.getHttpServer())
      .post('/api/v1/work-orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        subject: 'M7-R2 Snapshot Attribution Test',
        description: 'Verify resolved_assignee_id snapshot survives post-resolve reassignment.',
        categoryUuid,
      })
      .expect(201);

    const woUuid = created.body.uuid as string;

    // Assign to tech1, reassign to tech2 BEFORE resolve
    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ assigneeUuid: tech1Uuid })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ assigneeUuid: tech2Uuid })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/transitions`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: WorkOrderStatus.IN_PROGRESS })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/v1/work-orders/${woUuid}/transitions`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: WorkOrderStatus.RESOLVED,
        resolutionSummary: 'Resolved by tech2 after pre-resolve reassignment.',
      })
      .expect(200);

    // Simulate post-resolve reassignment back to tech1 in DB to verify resolved snapshot immutability
    await dataSource.query(
      `UPDATE work_orders SET assignee_id = (SELECT id FROM users WHERE uuid = $1) WHERE uuid = $2`,
      [tech1Uuid, woUuid],
    );

    const afterRes = await request(app.getHttpServer())
      .get('/api/v1/dashboard/technician-performance')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(getResolvedCount(afterRes.body, tech2Uuid)).toBe(tech2Before + 1);
    expect(getResolvedCount(afterRes.body, tech1Uuid)).toBe(tech1Before);

    // Cleanup test work order
    await dataSource.query(`DELETE FROM work_orders WHERE uuid = $1`, [woUuid]);
  });
});
