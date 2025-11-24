import { Decimal } from '@prisma/client/runtime/library';

export function formatPrice(price: number | Decimal): string {
  const numPrice = typeof price === 'number' ? price : price.toNumber();
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
  }).format(numPrice);
}

export function formatPhoneNumber(phone: string): string {
  // Remove all non-digit characters except +
  const cleaned = phone.replace(/[^\d+]/g, '');
  return cleaned;
}

export function validatePhoneNumber(phone: string): boolean {
  // Basic phone validation: + followed by 1-15 digits
  const phoneRegex = /^\+?[1-9]\d{1,14}$/;
  return phoneRegex.test(phone);
}

export function getClientIp(req: { ip?: string; headers?: { [key: string]: string | string[] | undefined } }): string {
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

export function calculatePagination(page: number, limit: number, total: number) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

