import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}…`;
}

export function formatVectorPreview(vector: number[], count = 5): string {
  const preview = vector.slice(0, count).map((v) => v.toFixed(4));
  return `[${preview.join(', ')}${vector.length > count ? ', …' : ''}]`;
}
