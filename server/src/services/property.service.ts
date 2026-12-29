import { Prisma, PropertyStatus } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { CreatePropertyDto, UpdatePropertyDto, PropertyFilterDto } from '../types/property.types.js';
import { UploadService } from './upload.service.js';

export class PropertyService {
  // Obtener propiedades públicas (ACTIVA, SUSPENDIDA y RESERVADA; oculta VENDIDA)
  static async getPublicProperties(filters: PropertyFilterDto) {
    const {
      operationType,
      propertyType,
      city,
      minPrice,
      maxPrice,
      currency,
      bedrooms,
      featured,
      search,
      page = 1,
      limit = 12
    } = filters;

    const skip = (page - 1) * limit;

    const where: Prisma.PropertyWhereInput = {
      status: {
        in: [PropertyStatus.ACTIVA, PropertyStatus.SUSPENDIDA, PropertyStatus.RESERVADA]
      }
    };

    if (operationType) where.operationType = operationType;
    if (propertyType) where.propertyType = propertyType;
    if (currency) where.currency = currency;
    if (bedrooms !== undefined) where.bedrooms = { gte: bedrooms };
    if (featured !== undefined) where.featured = featured;

    if (city) {
      where.city = { contains: city, mode: 'insensitive' };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined) where.price.gte = minPrice;
      if (maxPrice !== undefined) where.price.lte = maxPrice;
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
        { address: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [total, properties] = await Promise.all([
      prisma.property.count({ where }),
      prisma.property.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ featured: 'desc' }, { createdAt: 'desc' }],
        include: {
          images: {
            orderBy: [{ isCover: 'desc' }, { order: 'asc' }]
          }
        }
      })
    ]);

    return {
      properties,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  // Obtener una propiedad por ID
  static async getPropertyById(id: string, includeAllStatus: boolean = false) {
    const property = await prisma.property.findUnique({
      where: { id },
      include: {
        images: {
          orderBy: [{ isCover: 'desc' }, { order: 'asc' }]
        }
      }
    });

    if (!property) {
      const error: any = new Error('Propiedad no encontrada');
      error.statusCode = 404;
      throw error;
    }

    const publicVisibleStatuses: PropertyStatus[] = [
      PropertyStatus.ACTIVA,
      PropertyStatus.SUSPENDIDA,
      PropertyStatus.RESERVADA
    ];

    if (!includeAllStatus && !publicVisibleStatuses.includes(property.status)) {
      const error: any = new Error('Esta publicación ya no se encuentra disponible');
      error.statusCode = 404;
      throw error;
    }

    return property;
  }

  // Listar todas las propiedades para el panel de administración
  static async getAdminProperties(page: number = 1, limit: number = 20, status?: PropertyStatus, search?: string) {
    const skip = (page - 1) * limit;
    const where: Prisma.PropertyWhereInput = {};

    if (status) where.status = status;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
        { address: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [
      total,
      properties,
      activeCount,
      suspendedCount,
      reservedCount,
      soldCount,
      allTotal
    ] = await Promise.all([
      prisma.property.count({ where }),
      prisma.property.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          images: {
            orderBy: [{ isCover: 'desc' }, { order: 'asc' }]
          }
        }
      }),
      prisma.property.count({ where: { status: PropertyStatus.ACTIVA } }),
      prisma.property.count({ where: { status: PropertyStatus.SUSPENDIDA } }),
      prisma.property.count({ where: { status: PropertyStatus.RESERVADA } }),
      prisma.property.count({ where: { status: PropertyStatus.VENDIDA } }),
      prisma.property.count()
    ]);

    return {
      properties,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        counts: {
          total: allTotal,
          active: activeCount,
          suspended: suspendedCount,
          reserved: reservedCount,
          sold: soldCount
        }
      }
    };
  }

  // Crear nueva propiedad
  static async createProperty(data: CreatePropertyDto) {
    const { images, ...propertyData } = data;

    return await prisma.property.create({
      data: {
        ...propertyData,
        images: {
          create: images.map((img, index) => ({
            url: img.url,
            publicId: img.publicId,
            order: img.order ?? index,
            isCover: img.isCover ?? index === 0
          }))
        }
      },
      include: {
        images: {
          orderBy: [{ isCover: 'desc' }, { order: 'asc' }]
        }
      }
    });
  }

  // Actualizar propiedad existente
  static async updateProperty(id: string, data: UpdatePropertyDto) {
    const { images, ...propertyData } = data;

    // Verificar si existe y guardar imágenes previas para limpiar las removidas
    const existing = await this.getPropertyById(id, true);

    const updated = await prisma.$transaction(async (tx) => {
      // Si se proporcionaron imágenes para actualizar
      if (images !== undefined) {
        await tx.propertyImage.deleteMany({ where: { propertyId: id } });
        if (images.length > 0) {
          await tx.propertyImage.createMany({
            data: images.map((img, index) => ({
              propertyId: id,
              url: img.url,
              publicId: img.publicId,
              order: img.order ?? index,
              isCover: img.isCover ?? index === 0
            }))
          });
        }
      }

      return await tx.property.update({
        where: { id },
        data: propertyData,
        include: {
          images: {
            orderBy: [{ isCover: 'desc' }, { order: 'asc' }]
          }
        }
      });
    });

    if (images !== undefined) {
      const remainingIds = new Set(images.map((img) => img.publicId));
      const removedIds = existing.images
        .map((img) => img.publicId)
        .filter((pid) => !remainingIds.has(pid));

      if (removedIds.length > 0) {
        await Promise.allSettled(removedIds.map((pid) => UploadService.deleteAsset(pid)));
      }
    }

    return updated;
  }

  // Cambio rápido de estado (Activa, Suspendida, Reservada, Vendida)
  static async updateStatus(id: string, status: PropertyStatus) {
    await this.getPropertyById(id, true);

    return await prisma.property.update({
      where: { id },
      data: { status },
      select: {
        id: true,
        title: true,
        status: true,
        updatedAt: true
      }
    });
  }

  // Eliminar propiedad
  static async deleteProperty(id: string) {
    const existing = await this.getPropertyById(id, true);

    const deleted = await prisma.property.delete({
      where: { id }
    });

    if (existing.images.length > 0) {
      await Promise.allSettled(
        existing.images.map((img) => UploadService.deleteAsset(img.publicId))
      );
    }

    return deleted;
  }
}
