import type { ReactNode } from 'react';
import { isWebLink } from '@/lib/utils';

/** Opens in a new tab. Shows nothing when the address is missing or not a web address. */
export function WebLink({ href, children = 'Open' }: { href?: string; children?: ReactNode }) {
  if (!isWebLink(href)) return null;
  return (
    <a href={href} target="_blank" rel="noopener">
      {children}
    </a>
  );
}
