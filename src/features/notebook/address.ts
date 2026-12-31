import { isWebLink } from '@/lib/utils';

/** "example.com/page" becomes a full address; null when it cannot be one. */
export function toAddress(text: string): string | null {
  const url = isWebLink(text.trim()) ? text.trim() : `https://${text.trim()}`;
  try {
    return new URL(url).hostname.includes('.') ? url : null;
  } catch {
    return null;
  }
}
