import { SocialLinks } from '../types/union';

export function sanitizeUrl(url: string | undefined | null): string {
  if (!url) return '';
  const trimmed = url.trim().slice(0, 500);
  if (trimmed === '') return '';
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  ) {
    return trimmed;
  }
  return '';
}

export function sanitizeSocialLinks(links?: SocialLinks): SocialLinks {
  return {
    instagram: sanitizeUrl(links?.instagram).slice(0, 300),
    twitter: sanitizeUrl(links?.twitter).slice(0, 300),
    linkedin: sanitizeUrl(links?.linkedin).slice(0, 300),
    youtube: sanitizeUrl(links?.youtube).slice(0, 300),
  };
}

export function clampText(val: string | undefined | null, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

export function isValidEmail(email: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()) && email.trim().length <= 160;
}

export function isValidDateYMD(dateStr: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim());
}

export const BOOTSTRAP_SUPER_ADMIN_EMAIL = 'muhammedafeef2010@gmail.com';
export const BOOTSTRAP_SUPER_ADMIN_EMAILS = [
  'muhammedafeef2010@gmail.com',
  'shamirkarulai177@gmail.com',
];
