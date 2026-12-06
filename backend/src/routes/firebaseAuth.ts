import { FastifyInstance } from 'fastify';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { queryWithFailover as query } from '../db/adapters/index.js';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export async function firebaseAuthRoutes(app: FastifyInstance) {
  // Inicializar Firebase Admin (Solo una vez)
  if (getApps().length === 0) {
    try {
      let serviceAccount;

      // Ruta 1: Render Secret File (si estamos en producción)
      const renderSecretPath = '/etc/secrets/firebase-service-account.json';
      // Ruta 2: Archivo local en el backend
      const localPath = path.join(process.cwd(), 'firebase-service-account.json');

      if (fs.existsSync(renderSecretPath)) {
        serviceAccount = JSON.parse(fs.readFileSync(renderSecretPath, 'utf8'));
        app.log.info("✅ Firebase Admin: Credenciales cargadas desde /etc/secrets (Render)");
      } else if (fs.existsSync(localPath)) {
        serviceAccount = JSON.parse(fs.readFileSync(localPath, 'utf8'));
        app.log.info("✅ Firebase Admin: Credenciales cargadas desde archivo local");
      } 
      // Ruta 3: Variable de Entorno
      else if (process.env.FIREBASE_SERVICE_ACCOUNT) {
        serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
        app.log.info("✅ Firebase Admin: Credenciales cargadas desde Variable de Entorno");
      } else {
        throw new Error("No se encontró FIREBASE_SERVICE_ACCOUNT ni el archivo firebase-service-account.json");
      }

      initializeApp({
        credential: cert(serviceAccount)
      });
      app.log.info("🚀 Firebase Admin inicializado correctamente.");
    } catch (e) {
      app.log.error(`❌ Error inicializando Firebase Admin: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  app.post('/auth/firebase', async (req, reply) => {
    const { idToken } = req.body as { idToken: string };
    if (!idToken) return reply.code(400).send({ error: 'Token faltante' });

    try {
      // 1. Verificar el token de Firebase
      const decodedToken = await getAuth().verifyIdToken(idToken);
      const email = decodedToken.email;
      const name = decodedToken.name || email?.split('@')[0] || 'Usuario';
      const alias = email?.split('@')[0] || 'user';

      if (!email) throw new Error('El usuario de Google no tiene un email válido');

      // 2. Buscar o crear usuario en Turso
      let res = await query('SELECT * FROM users WHERE email = ?', [email]);
      let user = res.rows[0];

      if (!user) {
        const userId = crypto.randomUUID();
        await query(
          'INSERT INTO users (id, email, name, alias) VALUES (?, ?, ?, ?)', 
          [userId, email, name, alias]
        );
        res = await query('SELECT * FROM users WHERE id = ?', [userId]);
        user = res.rows[0];
      }

      // 3. Generar tu propio JWT de IDKMEDIA
      const jwtToken = app.jwt.sign({ userId: user.id, email: user.email });
      
      return reply.send({ 
        accessToken: jwtToken, 
        user: { id: user.id, alias: user.alias, name: user.name } 
      });

    } catch (error: any) {
      app.log.error("Error validando token de Firebase:", error);
      return reply.code(401).send({ error: 'Token de Firebase inválido o expirado' });
    }
  });
}
