import { Currency } from '../types/property.types';
import { brandConfig } from '../config/brand.config';

export const formatPrice = (price: number | string, currency: Currency): string => {
  const numericPrice = Number(price);
  const symbol = currency === 'USD' ? 'USD ' : '$ ';
  const formatted = Number.isFinite(numericPrice)
    ? new Intl.NumberFormat('es-AR', {
        maximumFractionDigits: 0
      }).format(numericPrice)
    : '0';

  return `${symbol}${formatted}`;
};

export const formatArea = (m2: number | string): string => {
  const numericArea = Number(m2);
  const formatted = Number.isFinite(numericArea)
    ? new Intl.NumberFormat('es-AR').format(numericArea)
    : '0';
  return `${formatted} m²`;
};

export const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(date);
};

export const buildWhatsAppUrl = (phone: string, propertyTitle: string, propertyUrl: string): string => {
  const cleanPhone = phone.replace(/\D/g, '');
  const message = encodeURIComponent(
    `¡Hola ${brandConfig.name}! Me interesa obtener más información sobre la propiedad: "${propertyTitle}".\nEnlace: ${propertyUrl}`
  );
  return `https://wa.me/${cleanPhone}?text=${message}`;
};
