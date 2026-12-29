import { checkAndSeedDatabase } from './utils/seed-db.js';
import { paymentRoutes } from './routes/payments.js';
import { venuesRoutes } from './routes/venuesRoutes.js';
import { githubAuthRoutes } from './routes/githubAuth.js';
import { firebaseAuthRoutes } from './routes/firebaseAuth.js';
import { googleAuthRoutes } from './routes/googleAuth.js';
import { proxyAuthRoutes } from './routes/proxyAuth.js';
import { otpAuthRoutes } from './routes/otpAuth.js';
import { passkeyAuthRoutes } from './routes/passkeyAuth.js';
import { sponsorsRoutes } from './routes/sponsorsRoutes.js';
import { venueLayoutsRoutes } from './routes/venueLayoutsRoutes.js';
import { venueIngestRoutes } from './routes/venueIngestRoutes.js';
import { publicEventsRoutes } from './routes/publicEventsRoutes.js';
import { venueTaxonomyRoutes } from './routes/venueTaxonomyRoutes.js';
import helmet from '@fastify/helmet';
import { businessRoutes } from './routes/businessRoutes.js';
import { qvapayRoutes } from './routes/qvapayRoutes.js';
import { organizerLiveRoutes } from './routes/organizerLiveRoutes.js';
import { ticketScanRoutes } from './routes/ticketScanRoutes.js';
import { ticketingRoutes } from './routes/ticketingRoutes.js';
import Fastify from 'fastify';
import * as Sentry from '@sentry/node';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import jwt from '@fastify/jwt';
import { env } from './config/env.js';
import { callRoutes } from './routes/calls.js';
import { logRoutes } from './routes/logs.js';
import { qvapayWebhookRoutes } from './routes/qvapayWebhook.js';
import { catalogRoutes } from './routes/catalog.js';

import { authRoutes } from './routes/auth.js';
import { postRoutes } from './routes/posts.js';
import { storyRoutes } from './routes/stories.js';
import { repostRoutes } from './routes/reposts.js';
import { streamRoutes } from './routes/streams.js';
import { followRoutes } from './routes/follows.js';
import { commentRoutes } from './routes/comments.js';
import { notificationRoutes } from './routes/notifications.js';
import { profileRoutes } from './routes/profile.js';
import { searchRoutes } from './routes/search.js';
import { hashtagRoutes } from './routes/hashtags.js';
import { vibeRoutes } from './routes/vibes.js';
import { legacyRoutes } from './routes/legacy.js';
import { cardRoutes } from './routes/card.js';
import { recoveryRoutes } from './routes/recovery.js';
import { messageRoutes } from './routes/messages.js';
import { livekitRoutes } from './routes/livekit.js';
import { adminRoutes } from './routes/admin.js';
import { waitlistRoutes } from './routes/waitlist.js';
import { supplierRoutes } from './routes/suppliers.js';
import { influencerRoutes } from './routes/influencers.js';
import { crossBorderAdminRoutes } from './routes/crossBorderAdmin.js';
import { uploadRoutes } from './routes/uploads.js';
import { kycRoutes } from './routes/kycRoutes.js';
import multipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import { join } from 'path';
import { pool, query } from './db/pool.js';

if (process.env.SENTRY_DSN) {
  Sentry.init({ dsn: process.env.SENTRY_DSN, environment: process.env.NODE_ENV || 'dev', tracesSampleRate: 0.1 });
  console.log('✅ Sentry inicializado');
}

const app = Fastify({ logger: true });

await app.register(cors, {
  origin: [
    'http://localhost:5173',
    'https://idkfree-1.onrender.com',
    'https://idkfree.onrender.com',
    'https://www.idkfreegetid.dpdns.org',
    'https://idkfreegetid.dpdns.org'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
});

// 🛡️ Cabeceras de seguridad HTTP
await app.register(helmet, {
  contentSecurityPolicy: false, // Lo manejaremos en Cloudflare o Frontend
  crossOriginResourcePolicy: { policy: "cross-origin" },
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: true }
});
await app.register(rateLimit as any, {
  max: 100,
  timeWindow: '1 minute',
  errorResponseBuilder: () => ({ error: 'Demasiadas peticiones. Intenta de nuevo en 1 minuto.' }),
});
await app.register(jwt, { secret: env.jwtSecret });

  // Decorador global para verificar el token JWT en las rutas
  app.decorate('authenticate', async function (request: any, reply: any) {
    try {
      await request.jwtVerify();
    } catch (err) {
      reply.send(err);
    }
  });

  // === Auth audit log — visible en Render Application Logs ===
  // Detecta cualquier login/register exitoso y loguea userId + alias + IP + UA
  app.addHook('onSend', async (req: any, reply: any, payload: any) => {
    try {
      const url: string = req.url || '';
      const isAuth = req.method === 'POST' && /^\/api\/auth\/(login|github|register|google)/.test(url);
      if (!isAuth) return payload;
      const sc: number = reply.statusCode;
      if (sc >= 200 && sc < 300) {
        let body: any = payload;
        try { body = typeof payload === 'string' ? JSON.parse(payload) : payload; } catch {}
        const u = body?.user || {};
        const userId = body?.userId || u?.id || u?.userId;
        const alias = body?.alias || u?.alias;
        const name = body?.name || u?.name;
        if (userId) {
          req.log.info({
            event: 'auth_login_success',
            route: url,
            userId,
            alias,
            name,
            ip: req.ip,
            ua: req.headers?.['user-agent'],
          }, `✅ Login OK [${url}] → ${alias || userId}`);
        }
      } else if (sc >= 400) {
        req.log.warn({
          event: 'auth_login_failure',
          route: url,
          status: sc,
          email: req.body?.email,
          ip: req.ip,
        }, `❌ Login FAIL [${url}] → ${sc}`);
      }
    } catch { /* silent */ }
    return payload;
  });


await app.register(multipart, { limits: { fileSize: 25 * 1024 * 1024 } });
await app.register(fastifyStatic, { root: join(process.cwd(), 'uploads'), prefix: '/uploads/' });

await app.register(callRoutes, { prefix: '/api' });
  app.register(logRoutes, { prefix: '/api' });
  app.register(authRoutes, { prefix: '/api' });
  app.register(waitlistRoutes, { prefix: '/api' });
  app.register(supplierRoutes, { prefix: '/api' });
  app.register(influencerRoutes, { prefix: '/api' });
  app.register(crossBorderAdminRoutes, { prefix: '/api' });
  
  app.register(catalogRoutes, { prefix: '/api' });
  
// ============================================================
// RAW BODY PARSER (solo para webhooks que necesitan HMAC)
// ============================================================
app.addContentTypeParser(
  'application/json',
  { parseAs: 'string', bodyLimit: 1024 * 100 },
  function (req, body, done) {
    try {
      // Convertir a string siempre (body puede ser string o Buffer)
      const rawBodyStr = typeof body === 'string' ? body : body.toString('utf8');
      
      // Guardar raw body para HMAC de webhooks
      (req as any).rawBody = rawBodyStr;
      
      // Parsear JSON
      const parsed = rawBodyStr.length === 0 ? {} : JSON.parse(rawBodyStr);
      done(null, parsed);
    } catch (err: any) {
      done(err, undefined);
    }
  }
);

app.register(qvapayWebhookRoutes, { prefix: '/api' });
await app.register(postRoutes, { prefix: '/api' });
  app.register(storyRoutes, { prefix: '/api' });
  app.register(repostRoutes, { prefix: '/api' });
  app.register(streamRoutes, { prefix: '/api' });
await app.register(followRoutes, { prefix: '/api' });
await app.register(commentRoutes, { prefix: '/api' });
await app.register(notificationRoutes, { prefix: '/api' });
await app.register(profileRoutes, { prefix: '/api' });
await app.register(searchRoutes, { prefix: '/api' });
await app.register(hashtagRoutes, { prefix: '/api' });
await app.register(vibeRoutes, { prefix: '/api' });
await app.register(legacyRoutes, { prefix: '/api' });
await app.register(cardRoutes, { prefix: '/api' });
await app.register(recoveryRoutes, { prefix: '/api' });
await app.register(adminRoutes, { prefix: '/api' });
  app.register(livekitRoutes, { prefix: '/api' });
  app.register(messageRoutes, { prefix: '/api' });
await app.register(uploadRoutes, { prefix: '/api' });
await app.register(kycRoutes, { prefix: '/api' });
await app.register(qvapayRoutes, { prefix: '/api' });
await app.register(organizerLiveRoutes, { prefix: '/api' });
await app.register(ticketScanRoutes, { prefix: '/api' });
await app.register(paymentRoutes, { prefix: '/api' });
  app.register(venuesRoutes, { prefix: '/api' });
  app.register(githubAuthRoutes, { prefix: '/api' });
  app.register(firebaseAuthRoutes, { prefix: '/api' });
  app.register(googleAuthRoutes, { prefix: '/api' });
  app.register(proxyAuthRoutes, { prefix: '/api' });
  app.register(otpAuthRoutes, { prefix: '/api' });
  app.register(passkeyAuthRoutes, { prefix: '/api' });
  app.register(sponsorsRoutes, { prefix: '/api' });
  app.register(venueLayoutsRoutes, { prefix: '/api' });
  app.register(venueIngestRoutes, { prefix: '/api' });
  app.register(publicEventsRoutes, { prefix: '/api' });
  app.register(venueTaxonomyRoutes, { prefix: '/api' });
await app.register(ticketingRoutes, { prefix: '/api' });

// Capturar tiempo de arranque para calcular uptime
const _startedAt = Date.now();

app.get('/health', async () => {
  const uptimeMs = Date.now() - _startedAt;
  return {
    status: 'ok',
    version: '2.0.0',
    time: new Date().toISOString(),
    db_engine: process.env.DB_ENGINE ?? 'sqlite',
    uptime_s: Math.floor(uptimeMs / 1000),
    node_version: process.version,
    env: process.env.NODE_ENV ?? 'development',
  };
});

try {
  // ============================================================
// CRON: Ejecutar borrado de cuentas FÉNIX pendientes (>24h)
// ============================================================
async function cleanupFenix() {
  try {
    const { query } = await import('./db/pool.js');
    const res = await query(
      `DELETE FROM users WHERE id IN (
        SELECT user_id FROM card_keys
        WHERE pending_deletion_at IS NOT NULL
          AND pending_deletion_at < datetime('now')
      )`
    );
    if ((res as any).changes > 0) {
      console.log(`[FENIX] ${(res as any).changes} cuenta(s) borrada(s) por vencimiento`);
    }
  } catch (e) {
    console.error('[FENIX] error en cron de limpieza:', e);
  }
}

// Primera ejecución: 5 min después del arranque
// Recurrente: cada 1 hora
setTimeout(() => {
  cleanupFenix();
  setInterval(cleanupFenix, 3600_000);
}, 5 * 60_000);

await app.register(businessRoutes, { prefix: '/api' });

await checkAndSeedDatabase(app);
  Sentry.setupFastifyErrorHandler(app);
app.listen({ port: Number(env.port), host: '0.0.0.0' });
  console.log(`OK Aldea v2.0 escuchando en el puerto ${env.port}`);
} catch (err) { app.log.error(err); process.exit(1); }

process.on('SIGTERM', async () => { await app.close(); await pool.end(); process.exit(0); });
