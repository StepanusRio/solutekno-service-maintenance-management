import { readFileSync } from 'node:fs';
import { TlsOptions } from 'node:tls';

export interface DatabaseEnvSettings {
  host: string;
  port: number;
  user: string;
  password: string;
  name: string;
  ssl: boolean | TlsOptions;
}

function requireEnvInProduction(key: string, devFallback: string): string {
  const value = process.env[key]?.trim();
  if (value) {
    return value;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error(`Missing required production environment variable: ${key}`);
  }
  return devFallback;
}

export function resolveDatabaseSsl(): boolean | TlsOptions {
  if (process.env.DATABASE_SSL !== 'true') {
    return false;
  }

  const rejectUnauthorized = process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false';
  const caPath = process.env.DATABASE_SSL_CA_PATH?.trim();
  const caInline = process.env.DATABASE_SSL_CA?.trim();

  if (caPath) {
    return {
      rejectUnauthorized,
      ca: readFileSync(caPath, 'utf8'),
    };
  }

  if (caInline) {
    return {
      rejectUnauthorized,
      ca: caInline.replace(/\\n/g, '\n'),
    };
  }

  return { rejectUnauthorized };
}

export function resolveDatabaseConfig(): DatabaseEnvSettings {
  return {
    host: requireEnvInProduction('DATABASE_HOST', 'localhost'),
    port: Number.parseInt(process.env.DATABASE_PORT ?? '5432', 10),
    user: requireEnvInProduction('DATABASE_USER', 'ssm_user'),
    password: requireEnvInProduction('DATABASE_PASSWORD', 'ssm_password'),
    name: requireEnvInProduction('DATABASE_NAME', 'ssm_db'),
    ssl: resolveDatabaseSsl(),
  };
}

export const envConfig = () => ({
  port: Number.parseInt(process.env.PORT ?? '3001', 10),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
  database: resolveDatabaseConfig(),
});
