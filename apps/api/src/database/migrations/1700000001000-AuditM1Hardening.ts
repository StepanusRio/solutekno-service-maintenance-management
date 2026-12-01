import { MigrationInterface, QueryRunner } from 'typeorm';

export class AuditM1Hardening1700000001000 implements MigrationInterface {
  name = 'AuditM1Hardening1700000001000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE users
      SET email = LOWER(TRIM(email))
      WHERE email <> LOWER(TRIM(email));
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX uq_users_email_lower ON users (LOWER(email));
    `);

    await queryRunner.query(`
      ALTER TABLE work_orders
      ADD COLUMN deleted_at TIMESTAMPTZ NULL;
    `);

    await queryRunner.query(`
      CREATE INDEX idx_work_orders_deleted_at ON work_orders (deleted_at);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_work_orders_deleted_at;`);
    await queryRunner.query(`ALTER TABLE work_orders DROP COLUMN IF EXISTS deleted_at;`);
    await queryRunner.query(`DROP INDEX IF EXISTS uq_users_email_lower;`);
  }
}
