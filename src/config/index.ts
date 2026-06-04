import { validateEnv } from './env.js';

const env = validateEnv();

export const config = {
  env: env.NODE_ENV,
  isDevelopment: env.NODE_ENV === 'development',
  isProduction: env.NODE_ENV === 'production',
  isTest: env.NODE_ENV === 'test',
  server: {
    port: env.PORT,
    host: env.HOST,
  },
  database: {
    url: env.DATABASE_URL,
  },
  logging: {
    level: env.LOG_LEVEL,
  },
  email: {
    sendgridApiKey: env.SENDGRID_API_KEY,
    adminEmail: env.ADMIN_EMAIL,
    referralNotificationEnabled: env.REFERRAL_NOTIFICATION_ENABLED,
  },
  admin: {
    apiToken: env.ADMIN_API_TOKEN,
  },
} as const;
