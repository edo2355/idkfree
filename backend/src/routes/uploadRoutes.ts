import { FastifyInstance } from 'fastify';
import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'stream';

// Cloudinary leerá automáticamente la variable CLOUDINARY_URL del entorno
cloudinary.config(true);

export async function uploadRoutes(app: FastifyInstance) {
  app.post('/upload', async (req, reply) => {
    try {
      // 1. Obtener el archivo del multipart
      const data = await req.file();
      if (!data) {
        return reply.code(400).send({ error: 'No se envió ningún archivo' });
      }

      // 2. Convertir el stream a buffer para subirlo a Cloudinary
      const buffer = await data.toBuffer();
      
      // 3. Subir a Cloudinary usando un stream
      const uploadResult = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: 'idkmedia', // Carpeta donde se guardarán las imágenes
            resource_type: 'auto',
            transformation: [
              { width: 1200, crop: 'limit' }, // Máximo 1200px de ancho
              { quality: 'auto', fetch_format: 'auto' } // WebP automático y compresión
            ]
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );

        // Convertir el buffer a stream y enviarlo a Cloudinary
        const stream = Readable.from(buffer);
        stream.pipe(uploadStream);
      });

      // 4. Devolver la URL optimizada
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
