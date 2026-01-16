import { NextRequest } from 'next/server';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SAFE_STRING_REGEX = /^[a-zA-Z0-9_\-.\s@]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[0-9\s\-()]{6,20}$/;

export function isValidUUID(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

export function sanitizeString(value: unknown, maxLength = 255): string {
  if (typeof value !== 'string') return '';
  return value.trim().substring(0, maxLength);
}

export function sanitizeForSQL(value: string): string {
  return value.replace(/['";\\]/g, '');
}

export function isValidModuleCode(code: unknown): boolean {
  if (typeof code !== 'string') return false;
  const validModuleCodes = [
    'STUDENTS', 'TEACHERS', 'PARENTS', 'STAFF', 'CLASSES', 'SECTIONS',
    'SUBJECTS', 'EXAMS', 'ASSIGNMENTS', 'ATTENDANCE', 'TIMETABLE',
    'FEES', 'LIBRARY', 'TRANSPORT', 'NOTIFICATIONS', 'REPORTS',
    'SETTINGS', 'USERS', 'ROLES', 'PERMISSIONS'
  ];
  return validModuleCodes.includes(code.toUpperCase());
}

export function isValidActionCode(code: unknown): boolean {
  if (typeof code !== 'string') return false;
  const validActionCodes = ['view', 'create', 'update', 'delete', 'export', 'import', 'manage'];
  return validActionCodes.includes(code.toLowerCase());
}

export function validateEmail(email: unknown): boolean {
  if (typeof email !== 'string') return false;
  return EMAIL_REGEX.test(email) && email.length <= 254;
}

export function validatePhone(phone: unknown): boolean {
  if (typeof phone !== 'string') return false;
  return PHONE_REGEX.test(phone);
}

export function isSafeString(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  return SAFE_STRING_REGEX.test(value);
}

export function validateRequestBody<T extends Record<string, unknown>>(
  body: unknown,
  requiredFields: (keyof T)[],
  optionalFields: (keyof T)[] = []
): { valid: boolean; error?: string; data?: T } {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Invalid request body' };
  }

  const data = body as Record<string, unknown>;
  const allAllowedFields = new Set([...requiredFields, ...optionalFields] as string[]);

  for (const field of requiredFields) {
    if (data[field as string] === undefined || data[field as string] === null) {
      return { valid: false, error: `Missing required field: ${String(field)}` };
    }
  }

  const unknownFields = Object.keys(data).filter(key => !allAllowedFields.has(key));
  if (unknownFields.length > 0) {
    return { valid: false, error: `Unknown fields: ${unknownFields.join(', ')}` };
  }

  return { valid: true, data: data as T };
}

export interface CSRFValidationResult {
  valid: boolean;
  error?: string;
}

export function validateCSRFToken(request: NextRequest, token?: string): CSRFValidationResult {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');

  if (origin) {
    try {
      const originUrl = new URL(origin);
      const hostWithoutPort = host?.split(':')[0];
      const originHostWithoutPort = originUrl.host.split(':')[0];

      if (hostWithoutPort && originHostWithoutPort !== hostWithoutPort &&
          originHostWithoutPort !== 'localhost' && !originHostWithoutPort.endsWith('.supabase.co')) {
        return { valid: false, error: 'Origin mismatch' };
      }
    } catch {
      return { valid: false, error: 'Invalid origin header' };
    }
  }

  const referer = request.headers.get('referer');
  if (referer && host) {
    try {
      const refererUrl = new URL(referer);
      const hostWithoutPort = host.split(':')[0];
      const refererHostWithoutPort = refererUrl.host.split(':')[0];

      if (refererHostWithoutPort !== hostWithoutPort &&
          refererHostWithoutPort !== 'localhost' && !refererHostWithoutPort.endsWith('.supabase.co')) {
        return { valid: false, error: 'Referer mismatch' };
      }
    } catch {
      // Ignore invalid referer
    }
  }

  return { valid: true };
}

const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetTime: number;
}

export function checkRateLimit(
  identifier: string,
  maxRequests = 100,
  windowMs = 60000
): RateLimitResult {
  const now = Date.now();
  const key = identifier;
  const entry = rateLimitStore.get(key);

  if (!entry || now > entry.resetTime) {
    rateLimitStore.set(key, { count: 1, resetTime: now + windowMs });
    return { allowed: true, remaining: maxRequests - 1, resetTime: now + windowMs };
  }

  entry.count++;
  const remaining = Math.max(0, maxRequests - entry.count);

  if (entry.count > maxRequests) {
    return { allowed: false, remaining: 0, resetTime: entry.resetTime };
  }

  return { allowed: true, remaining, resetTime: entry.resetTime };
}

export function getClientIdentifier(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  const realIP = request.headers.get('x-real-ip');
  if (realIP) {
    return realIP;
  }
  return 'unknown';
}

export function sanitizeObject<T extends Record<string, unknown>>(
  obj: T,
  allowedFields: string[]
): Partial<T> {
  const result: Partial<T> = {};
  const allowedSet = new Set(allowedFields);

  for (const key of Object.keys(obj)) {
    if (allowedSet.has(key)) {
      const value = obj[key];
      if (typeof value === 'string') {
        result[key as keyof T] = sanitizeString(value) as T[keyof T];
      } else if (value !== null && value !== undefined) {
        result[key as keyof T] = value as T[keyof T];
      }
    }
  }

  return result;
}

export function escapeHtml(str: string): string {
  const htmlEscapes: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;',
  };
  return str.replace(/[&<>"'/]/g, (char) => htmlEscapes[char] || char);
}

export function validatePagination(
  page: unknown,
  limit: unknown,
  maxLimit = 100
): { page: number; limit: number; offset: number } {
  let parsedPage = typeof page === 'number' ? page : parseInt(String(page), 10);
  let parsedLimit = typeof limit === 'number' ? limit : parseInt(String(limit), 10);

  if (isNaN(parsedPage) || parsedPage < 1) parsedPage = 1;
  if (isNaN(parsedLimit) || parsedLimit < 1) parsedLimit = 20;
  if (parsedLimit > maxLimit) parsedLimit = maxLimit;

  return {
    page: parsedPage,
    limit: parsedLimit,
    offset: (parsedPage - 1) * parsedLimit,
  };
}
