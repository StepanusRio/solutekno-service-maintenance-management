import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1700000000000 implements MigrationInterface {
  name = 'InitialSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE SEQUENCE IF NOT EXISTS work_order_number_seq
      START WITH 1
      INCREMENT BY 1
      NO MINVALUE
      NO MAXVALUE
      CACHE 1;
    `);

    await queryRunner.query(`
      CREATE TABLE teams (
        id BIGSERIAL PRIMARY KEY,
        uuid UUID NOT NULL DEFAULT gen_random_uuid(),
        name VARCHAR(120) NOT NULL,
        description TEXT NULL,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT uq_teams_uuid UNIQUE (uuid),
        CONSTRAINT uq_teams_name UNIQUE (name)
      );
    `);

    await queryRunner.query(`
      CREATE TABLE users (
        id BIGSERIAL PRIMARY KEY,
        uuid UUID NOT NULL DEFAULT gen_random_uuid(),
        name VARCHAR(120) NOT NULL,
        email VARCHAR(255) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(40) NOT NULL DEFAULT 'REQUESTER',
        is_active BOOLEAN NOT NULL DEFAULT true,
        team_id BIGINT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT uq_users_uuid UNIQUE (uuid),
        CONSTRAINT uq_users_email UNIQUE (email),
        CONSTRAINT chk_users_role CHECK (role IN ('ADMIN', 'SERVICE_MANAGER', 'TECHNICIAN', 'REQUESTER')),
        CONSTRAINT fk_users_team FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE SET NULL
      );
    `);
    await queryRunner.query(`CREATE INDEX idx_users_team_id ON users (team_id);`);
    await queryRunner.query(`CREATE INDEX idx_users_role ON users (role);`);

    await queryRunner.query(`
      CREATE TABLE categories (
        id BIGSERIAL PRIMARY KEY,
        uuid UUID NOT NULL DEFAULT gen_random_uuid(),
        name VARCHAR(100) NOT NULL,
        description TEXT NULL,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT uq_categories_uuid UNIQUE (uuid),
        CONSTRAINT uq_categories_name UNIQUE (name)
      );
    `);

    await queryRunner.query(`
      CREATE TABLE assets (
        id BIGSERIAL PRIMARY KEY,
        uuid UUID NOT NULL DEFAULT gen_random_uuid(),
        asset_code VARCHAR(64) NOT NULL,
        name VARCHAR(160) NOT NULL,
        category_id BIGINT NULL,
        location VARCHAR(160) NOT NULL,
        condition VARCHAR(40) NOT NULL DEFAULT 'OPERATIONAL',
        description TEXT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT uq_assets_uuid UNIQUE (uuid),
        CONSTRAINT uq_assets_asset_code UNIQUE (asset_code),
        CONSTRAINT chk_assets_condition CHECK (condition IN ('OPERATIONAL', 'NEEDS_MAINTENANCE', 'OUT_OF_SERVICE', 'DECOMMISSIONED')),
        CONSTRAINT fk_assets_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
      );
    `);
    await queryRunner.query(`CREATE INDEX idx_assets_category_id ON assets (category_id);`);
    await queryRunner.query(`CREATE INDEX idx_assets_condition ON assets (condition);`);

    await queryRunner.query(`
      CREATE TABLE work_orders (
        id BIGSERIAL PRIMARY KEY,
        uuid UUID NOT NULL DEFAULT gen_random_uuid(),
        work_order_number VARCHAR(40) NOT NULL,
        subject VARCHAR(200) NOT NULL,
        description TEXT NOT NULL,
        status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
        priority VARCHAR(32) NOT NULL DEFAULT 'MEDIUM',
        requester_id BIGINT NOT NULL,
        assignee_id BIGINT NULL,
        team_id BIGINT NULL,
        category_id BIGINT NOT NULL,
        asset_id BIGINT NULL,
        due_date TIMESTAMPTZ NULL,
        resolution_summary TEXT NULL,
        resolved_at TIMESTAMPTZ NULL,
        closed_at TIMESTAMPTZ NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT uq_work_orders_uuid UNIQUE (uuid),
        CONSTRAINT uq_work_orders_number UNIQUE (work_order_number),
        CONSTRAINT chk_work_orders_status CHECK (status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'ON_HOLD', 'RESOLVED', 'CLOSED', 'CANCELLED')),
        CONSTRAINT chk_work_orders_priority CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
        CONSTRAINT fk_work_orders_requester FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE RESTRICT,
        CONSTRAINT fk_work_orders_assignee FOREIGN KEY (assignee_id) REFERENCES users(id) ON DELETE SET NULL,
        CONSTRAINT fk_work_orders_team FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE SET NULL,
        CONSTRAINT fk_work_orders_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
        CONSTRAINT fk_work_orders_asset FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE SET NULL
      );
    `);
    await queryRunner.query(`CREATE INDEX idx_work_orders_status ON work_orders (status);`);
    await queryRunner.query(`CREATE INDEX idx_work_orders_priority ON work_orders (priority);`);
    await queryRunner.query(`CREATE INDEX idx_work_orders_requester_id ON work_orders (requester_id);`);
    await queryRunner.query(`CREATE INDEX idx_work_orders_assignee_id ON work_orders (assignee_id);`);
    await queryRunner.query(`CREATE INDEX idx_work_orders_team_id ON work_orders (team_id);`);
    await queryRunner.query(`CREATE INDEX idx_work_orders_category_id ON work_orders (category_id);`);
    await queryRunner.query(`CREATE INDEX idx_work_orders_asset_id ON work_orders (asset_id);`);
    await queryRunner.query(`CREATE INDEX idx_work_orders_created_at ON work_orders (created_at);`);

    await queryRunner.query(`
      CREATE TABLE work_order_activities (
        id BIGSERIAL PRIMARY KEY,
        uuid UUID NOT NULL DEFAULT gen_random_uuid(),
        work_order_id BIGINT NOT NULL,
        actor_id BIGINT NOT NULL,
        activity_type VARCHAR(40) NOT NULL,
        previous_value VARCHAR(255) NULL,
        new_value VARCHAR(255) NULL,
        description TEXT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT uq_wo_activities_uuid UNIQUE (uuid),
        CONSTRAINT chk_wo_activities_type CHECK (activity_type IN ('CREATED', 'ASSIGNED', 'STATUS_CHANGED', 'PRIORITY_CHANGED', 'NOTE_ADDED', 'RESOLVED', 'CLOSED', 'CANCELLED')),
        CONSTRAINT fk_wo_activities_work_order FOREIGN KEY (work_order_id) REFERENCES work_orders(id) ON DELETE CASCADE,
        CONSTRAINT fk_wo_activities_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE RESTRICT
      );
    `);
    await queryRunner.query(`CREATE INDEX idx_wo_activities_work_order_created ON work_order_activities (work_order_id, created_at);`);
    await queryRunner.query(`CREATE INDEX idx_wo_activities_actor_id ON work_order_activities (actor_id);`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS work_order_activities;`);
    await queryRunner.query(`DROP TABLE IF EXISTS work_orders;`);
    await queryRunner.query(`DROP TABLE IF EXISTS assets;`);
    await queryRunner.query(`DROP TABLE IF EXISTS categories;`);
    await queryRunner.query(`DROP TABLE IF EXISTS users;`);
    await queryRunner.query(`DROP TABLE IF EXISTS teams;`);
    await queryRunner.query(`DROP SEQUENCE IF EXISTS work_order_number_seq;`);
  }
}
