import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddResolvedAttributionSnapshot1700000003000
  implements MigrationInterface
{
  name = 'AddResolvedAttributionSnapshot1700000003000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE work_orders
      ADD COLUMN resolved_assignee_id BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
      ADD COLUMN resolved_team_id BIGINT NULL REFERENCES teams(id) ON DELETE SET NULL;
    `);

    await queryRunner.query(`
      CREATE INDEX idx_work_orders_resolved_assignee_id ON work_orders(resolved_assignee_id);
    `);

    await queryRunner.query(`
      CREATE INDEX idx_work_orders_resolved_team_id ON work_orders(resolved_team_id);
    `);

    await queryRunner.query(`
      UPDATE work_orders
      SET
        resolved_assignee_id = assignee_id,
        resolved_team_id = team_id
      WHERE resolved_at IS NOT NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_work_orders_resolved_team_id;
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_work_orders_resolved_assignee_id;
    `);
    await queryRunner.query(`
      ALTER TABLE work_orders
      DROP COLUMN IF EXISTS resolved_team_id,
      DROP COLUMN IF EXISTS resolved_assignee_id;
    `);
  }
}
