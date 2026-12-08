import { FastifyInstance } from 'fastify';
import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'stream';

// Cloudinary leerá automáticamente la variable CLOUDINARY_URL
cloudinary.config(true);

export async function uploadRoutes(app: FastifyInstance) {
  app.post('/upload', async (req, reply) => {
    try {
      const data = await req.file();
      if (!data) {
        return reply.code(400).send({ error: 'No se envió ningún archivo' });
      }

      const buffer = await data.toBuffer();
      
      const uploadResult = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: 'idkmedia',
            resource_type: 'auto',
            transformation: [
              { width: 1200, crop: 'limit' },
              { quality: 'auto', fetch_format: 'auto' }
            ]
          },
          (error: any, result: any) => {
            if (error) reject(error);
            else resolve(result);
          }
        );

        const stream = Readable.from(buffer);
        stream.pipe(uploadStream);
      });

      const result = uploadResult as any;
      return reply.send({
        success: true,
        url: result.secure_url,
        public_id: result.public_id
      });

    } catch (error: any) {
      app.log.error(`Error subiendo a Cloudinary: ${error.message}`);
      return reply.code(500).send({ error: 'Error al subir la imagen' });
    }
  });
}
