import fs from 'fs';
import path from 'path';
import { UploadApiResponse } from 'cloudinary';
import { cloudinary } from '../config/cloudinary.js';
import { env } from '../config/env.js';

export class UploadService {
  static async uploadImage(fileBuffer: Buffer, folder: string = env.CLOUDINARY_FOLDER || 'moyapropiedades'): Promise<{ url: string; publicId: string }> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          transformation: [
            { quality: 'auto', fetch_format: 'auto' }, // Compresión inteligente y formato WebP automático
            { width: 1920, height: 1080, crop: 'limit' } // Máximo tamaño razonable
          ]
        },
        (error, result: UploadApiResponse | undefined) => {
          if (error || !result) {
            return reject(error || new Error('Error al procesar la imagen en Cloudinary'));
          }

          resolve({
            url: result.secure_url,
            publicId: result.public_id
          });
        }
      );

      uploadStream.end(fileBuffer);
    });
  }

  static async deleteImage(publicId: string): Promise<void> {
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (error) {
      console.warn(`[WARN] No se pudo eliminar la imagen ${publicId} de Cloudinary:`, error);
    }
  }

  static async deleteAsset(publicId: string): Promise<void> {
    if (!publicId || publicId.startsWith('demo_') || publicId.startsWith('qa_test_')) {
      return;
    }

    if (publicId.startsWith('local_')) {
      const safeName = path.basename(publicId.slice('local_'.length));
      if (!safeName) return;

      const uploadDir = path.resolve(process.cwd(), 'uploads');
      const filePath = path.resolve(uploadDir, safeName);

      if (!filePath.startsWith(uploadDir + path.sep)) {
        console.warn(`[WARN] Intento bloqueado de borrado fuera de uploads/: ${publicId}`);
        return;
      }

      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      return;
    }

    if (env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) {
      await this.deleteImage(publicId);
    }
  }
}
