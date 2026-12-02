import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AssetCondition, UserRole } from '@ssm/shared-types';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from './../src/app.module';

describe('Master Data APIs (e2e)', () => {
  let app: INestApplication;
  let adminToken: string;
  let picToken: string;
  let techToken: string;
  let requesterToken: string;

  const uniqueSuffix = Date.now().toString().slice(-6);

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

    [adminToken, picToken, techToken, requesterToken] = await Promise.all([
      loginAs('admin@primateknik.demo'),
      loginAs('pic@primateknik.demo'),
      loginAs('tech1@primateknik.demo'),
      loginAs('requester@primateknik.demo'),
    ]);
  });

  afterAll(async () => {
    await app.close();
  });

  it('Teams: CRUD, duplicate 409, pagination, and Admin-only write RBAC', async () => {
    const teamName = `Calibration Team ${uniqueSuffix}`;

    // Requester & PIC cannot create teams
    await request(app.getHttpServer())
      .post('/api/v1/teams')
      .set('Authorization', `Bearer ${requesterToken}`)
      .send({ name: teamName })
      .expect(403);
    await request(app.getHttpServer())
      .post('/api/v1/teams')
      .set('Authorization', `Bearer ${picToken}`)
      .send({ name: teamName })
      .expect(403);

    // Admin creates team
    const created = await request(app.getHttpServer())
      .post('/api/v1/teams')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: teamName, description: 'Test team' })
      .expect(201);
    expect(created.body.name).toBe(teamName);
    expect(created.body.uuid).toBeDefined();

    // Duplicate name (case-insensitive) -> 409
    await request(app.getHttpServer())
      .post('/api/v1/teams')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: teamName.toLowerCase() })
      .expect(409);

    // List with search & pagination (accessible by requester)
    const listRes = await request(app.getHttpServer())
      .get(`/api/v1/teams?search=${uniqueSuffix}&page=1&limit=10`)
      .set('Authorization', `Bearer ${requesterToken}`)
      .expect(200);
    expect(listRes.body.data.length).toBe(1);
    expect(listRes.body.meta.total).toBe(1);

    // Admin deactivates team
    const updated = await request(app.getHttpServer())
      .patch(`/api/v1/teams/${created.body.uuid}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false })
      .expect(200);
    expect(updated.body.isActive).toBe(false);
  });

  it('Categories: CRUD, duplicate 409, and Admin-only write RBAC', async () => {
    const catName = `Safety ${uniqueSuffix}`;

    await request(app.getHttpServer())
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${techToken}`)
      .send({ name: catName })
      .expect(403);

    const created = await request(app.getHttpServer())
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: catName })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: catName.toUpperCase() })
      .expect(409);

    const fetched = await request(app.getHttpServer())
      .get(`/api/v1/categories/${created.body.uuid}`)
      .set('Authorization', `Bearer ${requesterToken}`)
      .expect(200);
    expect(fetched.body.name).toBe(catName);
  });

  it('Users: Admin CRUD, PIC read-only, Requester/Tech blocked, passwordHash hidden', async () => {
    // Requester and Technician cannot list users
    await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${requesterToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${techToken}`)
      .expect(403);

    // Service Manager can read users (for assignment) but cannot create
    const listPic = await request(app.getHttpServer())
      .get('/api/v1/users?role=TECHNICIAN')
      .set('Authorization', `Bearer ${picToken}`)
      .expect(200);
    expect(listPic.body.data.length).toBeGreaterThanOrEqual(2);
    expect(listPic.body.data[0].passwordHash).toBeUndefined();

    const email = `e2e.user.${uniqueSuffix}@primateknik.demo`;
    await request(app.getHttpServer())
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${picToken}`)
      .send({
        name: 'Blocked User',
        email,
        password: 'DemoPassword123!',
        role: UserRole.REQUESTER,
      })
      .expect(403);

    // Admin creates user
    const created = await request(app.getHttpServer())
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `E2E User ${uniqueSuffix}`,
        email: email.toUpperCase(),
        password: 'DemoPassword123!',
        role: UserRole.TECHNICIAN,
      })
      .expect(201);
    expect(created.body.email).toBe(email);
    expect(created.body.passwordHash).toBeUndefined();

    // Duplicate email -> 409
    await request(app.getHttpServer())
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Dup',
        email,
        password: 'DemoPassword123!',
        role: UserRole.REQUESTER,
      })
      .expect(409);

    // Admin deactivates user
    const deactivated = await request(app.getHttpServer())
      .patch(`/api/v1/users/${created.body.uuid}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false })
      .expect(200);
    expect(deactivated.body.isActive).toBe(false);
  });

  it('Assets: Admin/PIC write, Tech/Requester read, nullable category, duplicate 409, and asset work orders', async () => {
    const assetCode = `AST-E2E-${uniqueSuffix}`;

    // Tech & Requester cannot create assets
    await request(app.getHttpServer())
      .post('/api/v1/assets')
      .set('Authorization', `Bearer ${techToken}`)
      .send({ assetCode, name: 'Test Pump', location: 'Lab' })
      .expect(403);

    // Service Manager creates asset without category (nullable)
    const created = await request(app.getHttpServer())
      .post('/api/v1/assets')
      .set('Authorization', `Bearer ${picToken}`)
      .send({
        assetCode: assetCode.toLowerCase(),
        name: 'E2E Test Generator',
        location: 'Building C',
        condition: AssetCondition.OPERATIONAL,
      })
      .expect(201);
    expect(created.body.assetCode).toBe(assetCode);
    expect(created.body.category).toBeNull();

    // Duplicate assetCode -> 409
    await request(app.getHttpServer())
      .post('/api/v1/assets')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        assetCode,
        name: 'Dup Asset',
        location: 'Building C',
      })
      .expect(409);

    // Seeded asset AST-HVAC-001 has linked work orders
    const assetsList = await request(app.getHttpServer())
      .get('/api/v1/assets?search=AST-HVAC-001')
      .set('Authorization', `Bearer ${requesterToken}`)
      .expect(200);
    expect(assetsList.body.data.length).toBe(1);

    const woHistory = await request(app.getHttpServer())
      .get(`/api/v1/assets/${assetsList.body.data[0].uuid}/work-orders`)
      .set('Authorization', `Bearer ${requesterToken}`)
      .expect(200);
    expect(woHistory.body.data.length).toBeGreaterThanOrEqual(1);
  });
});
