import { FastifyInstance } from 'fastify';
import admin from 'firebase-admin';
import { queryWithFailover as query } from '../db/adapters/index.js';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export async function firebaseAuthRoutes(app: FastifyInstance) {
  // Inicializar Firebase Admin
  if (!admin.apps.length) {
    try {
      const serviceAccountPath = path.join(process.cwd(), 'firebase-service-account.json');
      const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
      });
      app.log.info("✅ Firebase Admin inicializado correctamente.");
    } catch (e) {
      app.log.error("❌ Error cargando firebase-service-account.json. Asegúrate de que el archivo existe en la carpeta backend.");
    }
  }

  app.post('/auth/firebase', async (req, reply) => {
    const { idToken } = req.body as { idToken: string };
    if (!idToken) return reply.code(400).send({ error: 'Token faltante' });

    try {
      // 1. Verificar el token con Firebase
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const email = decodedToken.email;
      const name = decodedToken.name || email?.split('@')[0] || 'Usuario';
      const alias = email?.split('@')[0] || 'user';

      if (!email) throw new Error('El usuario no tiene email');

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

      // 3. Generar JWT de IDKMEDIA para que el usuario navegue
      const jwtToken = app.jwt.sign({ userId: user.id, email: user.email });
      
      return reply.send({ 
        accessToken: jwtToken, 
        user: { id: user.id, alias: user.alias, name: user.name } 
      });

    } catch (error: any) {
      app.log.error("Error en Firebase Auth:", error);
      return reply.code(401).send({ error: 'Token inválido o problema de configuración' });
    }
  });
}
