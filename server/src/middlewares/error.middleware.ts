import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env.js';

export interface AppError extends Error {
  statusCode?: number;
}

export const errorHandler = (
  err: AppError,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
): void => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Error interno del servidor';

  if (err.name === 'MulterError') {
    statusCode = 400;
    const code = (err as any).code;
    if (code === 'LIMIT_FILE_SIZE') {
      message = 'Una o más imágenes superan el tamaño máximo permitido (10 MB).';
    } else if (code === 'LIMIT_FILE_COUNT') {
      message = 'Se excedió la cantidad máxima de imágenes permitidas (20).';
    } else if (code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Campo de archivo inesperado al subir imágenes.';
    } else {
      message = 'Error al procesar los archivos enviados.';
    }
  }

  console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err);

  res.status(statusCode).json({
    success: false,
    message,
    ...(env.NODE_ENV === 'development' && { stack: err.stack })
  });
};
