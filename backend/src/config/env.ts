import dotenv from 'dotenv';
dotenv.config();

// Validar que existan las variables críticas
const requiredEnvs = [
  'JWT_SECRET',
  'TURSO_DATABASE_URL',
  'TURSO_AUTH_TOKEN'
];

for (const env of requiredEnvs) {
  if (!process.env[env]) {
    throw new Error(`Missing required environment variable: ${env}`);
  }
}

export const env = {
  // Puerto como número (Fastify lo requiere así)
  port: Number(process.env.PORT) || 10000,
  jwtSecret: process.env.JWT_SECRET as string,
  tursoUrl: process.env.TURSO_DATABASE_URL as string,
  tursoToken: process.env.TURSO_AUTH_TOKEN as string,
  
  // Variables restauradas que el código necesita
  cardSecret: process.env.CARD_SECRET || 'default_card_secret_change_me',
  sanctionsBlockThreshold: Number(process.env.SANCTIONS_BLOCK_THRESHOLD) || 90,
  sanctionsReviewThreshold: Number(process.env.SANCTIONS_REVIEW_THRESHOLD) || 50,
  
  // Firebase
  firebaseServiceAccount: process.env.FIREBASE_SERVICE_ACCOUNT || null,
};
