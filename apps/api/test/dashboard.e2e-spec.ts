import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from './../src/app.module';

describe('Dashboard Summary (e2e)', () => {
  let app: INestApplication;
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

  it('GET /api/v1/dashboard/summary returns role-scoped DB aggregates', async () => {
    const [adminRes, reqRes] = await Promise.all([
      request(app.getHttpServer())
        .get('/api/v1/dashboard/summary')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200),
      request(app.getHttpServer())
        .get('/api/v1/dashboard/summary')
        .set('Authorization', `Bearer ${requesterToken}`)
        .expect(200),
    ]);

    expect(adminRes.body.kpis.total).toBeGreaterThanOrEqual(
      reqRes.body.kpis.total,
    );
    expect(Array.isArray(adminRes.body.byStatus)).toBe(true);
    expect(Array.isArray(adminRes.body.byPriority)).toBe(true);
    expect(Array.isArray(adminRes.body.assetConditions)).toBe(true);
    expect(adminRes.body.recentWorkOrders.length).toBeLessThanOrEqual(5);
  });
});
