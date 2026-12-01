import { Controller, Get, INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '@ssm/shared-types';
import cookieParser from 'cookie-parser';
import request, { Response } from 'supertest';
import { AppModule } from './../src/app.module';
import { Roles } from './../src/common/decorators/roles.decorator';

@Controller('test-rbac')
class TestRbacController {
  @Roles(UserRole.ADMIN)
  @Get('admin-only')
  adminOnly() {
    return { ok: true };
  }

  @Roles(UserRole.ADMIN, UserRole.SERVICE_MANAGER)
  @Get('manager-area')
  managerArea() {
    return { ok: true };
  }

  @Roles(UserRole.TECHNICIAN)
  @Get('technician-only')
  technicianOnly() {
    return { ok: true };
  }
}

describe('App & Auth (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [TestRbacController],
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
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health is public and returns ok', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200);

    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('@ssm/api');
    expect(res.headers['x-correlation-id']).toBeDefined();
  });

  it('GET /api/v1/auth/me without token returns 401 standardized error envelope', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .expect(401);

    expect(res.body.statusCode).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED');
    expect(res.body.path).toBe('/api/v1/auth/me');
    expect(res.body.correlationId).toBeDefined();
  });

  it('POST /api/v1/auth/login rejects invalid DTO with 400 VALIDATION_ERROR', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'not-an-email', password: '' })
      .expect(400);

    expect(res.body.statusCode).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(res.body.details)).toBe(true);
  });

  it('POST /api/v1/auth/login -> /me -> /refresh -> /logout revokes session', async () => {
    const loginRes: Response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'Admin@PrimaTeknik.demo', password: 'DemoPassword123!' })
      .expect(200);

    expect(loginRes.body.user.email).toBe('admin@primateknik.demo');
    expect(loginRes.body.user.role).toBe(UserRole.ADMIN);
    expect(loginRes.body.user.passwordHash).toBeUndefined();
    expect(typeof loginRes.body.accessToken).toBe('string');

    const cookies = loginRes.headers['set-cookie'] as unknown as string[];
    expect(cookies.some((c) => c.startsWith('ssm_access_token='))).toBe(true);
    expect(cookies.some((c) => c.startsWith('ssm_refresh_token='))).toBe(true);

    // Works via cookie
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Cookie', cookies)
      .expect(200);

    // Works via Bearer header
    const meBearer = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.accessToken}`)
      .expect(200);
    expect(meBearer.body.email).toBe('admin@primateknik.demo');

    // Refresh rotates tokens
    const refreshRes = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookies)
      .expect(200);
    const rotatedCookies = refreshRes.headers['set-cookie'] as unknown as string[];

    // Logout revokes tokenVersion
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Cookie', rotatedCookies)
      .expect(200);

    // Old refresh cookie is now rejected
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', rotatedCookies)
      .expect(401);
  });

  it('enforces RBAC across ADMIN, SERVICE_MANAGER, TECHNICIAN, and REQUESTER', async () => {
    const loginAs = async (email: string) => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email, password: 'DemoPassword123!' })
        .expect(200);
      return res.body.accessToken as string;
    };

    const [adminToken, picToken, techToken, reqToken] = await Promise.all([
      loginAs('admin@primateknik.demo'),
      loginAs('pic@primateknik.demo'),
      loginAs('tech1@primateknik.demo'),
      loginAs('requester@primateknik.demo'),
    ]);

    // Admin can access admin-only & manager-area, blocked from technician-only
    await request(app.getHttpServer())
      .get('/api/v1/test-rbac/admin-only')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/test-rbac/manager-area')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/test-rbac/technician-only')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(403);

    // Service Manager can access manager-area, blocked from admin-only
    await request(app.getHttpServer())
      .get('/api/v1/test-rbac/manager-area')
      .set('Authorization', `Bearer ${picToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/test-rbac/admin-only')
      .set('Authorization', `Bearer ${picToken}`)
      .expect(403);

    // Technician can access technician-only, blocked from manager-area
    await request(app.getHttpServer())
      .get('/api/v1/test-rbac/technician-only')
      .set('Authorization', `Bearer ${techToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/test-rbac/manager-area')
      .set('Authorization', `Bearer ${techToken}`)
      .expect(403);

    // Requester is blocked from all 3 protected role routes
    await request(app.getHttpServer())
      .get('/api/v1/test-rbac/admin-only')
      .set('Authorization', `Bearer ${reqToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get('/api/v1/test-rbac/technician-only')
      .set('Authorization', `Bearer ${reqToken}`)
      .expect(403);
  });
});
