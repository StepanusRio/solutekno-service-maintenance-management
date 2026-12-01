import { join } from 'node:path';
import { DataSource, DataSourceOptions } from 'typeorm';
import { resolveDatabaseConfig } from '../config/env.config';
import { DATABASE_ENTITIES } from './entities';

const db = resolveDatabaseConfig();

export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: db.host,
  port: db.port,
  username: db.user,
  password: db.password,
  database: db.name,
  ssl: db.ssl,
  entities: DATABASE_ENTITIES,
  migrations: [join(__dirname, 'migrations/*{.ts,.js}')],
  synchronize: false,
};

const AppDataSource = new DataSource(dataSourceOptions);

export default AppDataSource;
