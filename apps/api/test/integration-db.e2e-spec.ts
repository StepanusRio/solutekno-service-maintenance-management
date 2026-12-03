import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { AppModule } from './../src/app.module';

describe('Database Integration (M8.2)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    dataSource = app.get(DataSource);
  });

  afterAll(async () => {
    await app.close();
  });

  it('has all expected TypeORM migrations applied in order', async () => {
    const rows: Array<{ name: string }> = await dataSource.query(
      `SELECT name FROM migrations ORDER BY id ASC`,
    );
    const names = rows.map((r) => r.name);

    expect(names).toContain('InitialSchema1700000000000');
    expect(names).toContain('AuditM1Hardening1700000001000');
    expect(names).toContain('AddUserTokenVersion1700000002000');
    expect(names).toContain('AddResolvedAttributionSnapshot1700000003000');
  });

  it('rolls back transactional inserts cleanly without partial state', async () => {
    const qr = dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();

    const uniqueNumber = `WO-TEST-RB-${Date.now()}`;
    const [reqUser] = await qr.query(`SELECT id FROM users LIMIT 1`);
    const [cat] = await qr.query(`SELECT id FROM categories LIMIT 1`);

    await qr.query(
      `INSERT INTO work_orders (work_order_number, subject, description, requester_id, category_id)
       VALUES ($1, 'Rollback test', 'Transactional test', $2, $3)`,
      [uniqueNumber, reqUser.id, cat.id],
    );

    await qr.rollbackTransaction();
    await qr.release();

    const found: Array<{ id: string }> = await dataSource.query(
      `SELECT id FROM work_orders WHERE work_order_number = $1`,
      [uniqueNumber],
    );
    expect(found).toHaveLength(0);
  });

  it('enforces UNIQUE constraint on work_order_number and RESTRICT on category FK', async () => {
    const [existing] = await dataSource.query(
      `SELECT work_order_number, requester_id, category_id FROM work_orders LIMIT 1`,
    );

    await expect(
      dataSource.query(
        `INSERT INTO work_orders (work_order_number, subject, description, requester_id, category_id)
         VALUES ($1, 'Dup', 'Dup desc', $2, $3)`,
        [existing.work_order_number, existing.requester_id, existing.category_id],
      ),
    ).rejects.toThrow();

    await expect(
      dataSource.query(`DELETE FROM categories WHERE id = $1`, [
        existing.category_id,
      ]),
    ).rejects.toThrow();
  });
});
