import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUserTokenVersion1700000002000 implements MigrationInterface {
  name = 'AddUserTokenVersion1700000002000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE users
      ADD COLUMN token_version INT NOT NULL DEFAULT 1;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE users
      DROP COLUMN IF EXISTS token_version;
    `);
  }
}
