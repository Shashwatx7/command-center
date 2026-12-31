import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Joins class names; later Tailwind classes win over earlier ones. */
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export const isWebLink = (u?: string | null): u is string => /^https?:\/\//i.test(u || '');

/** "a · b", skipping anything empty. */
export const joinDots = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(' · ');

export const joinCommas = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(', ');
