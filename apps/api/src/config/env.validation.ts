type AppEnvironment = {
  PORT?: string;
  NODE_ENV?: string;
  CORS_ORIGIN?: string;
  DATABASE_HOST?: string;
  DATABASE_PORT?: string;
  DATABASE_USER?: string;
  DATABASE_PASSWORD?: string;
  DATABASE_NAME?: string;
  DATABASE_SSL?: string;
};

export function validateEnvironment(config: AppEnvironment) {
  const nodeEnv = config.NODE_ENV ?? "development";

  const required = [
    "DATABASE_HOST",
    "DATABASE_USER",
    "DATABASE_PASSWORD",
    "DATABASE_NAME",
  ] as const;

  if (nodeEnv === "production") {
    for (const key of required) {
      if (!config[key]) {
        throw new Error(`Missing required environment variable: ${key}`);
      }
    }
  }

  return config;
}
