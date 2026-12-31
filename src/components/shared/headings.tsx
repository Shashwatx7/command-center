import type { ReactNode } from 'react';
import { DecodedText } from '@/components/effects/decoded-text';

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="top">
      <h1>
        <DecodedText text={title} />
      </h1>
      <div>{children}</div>
    </div>
  );
}

export function SectionHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="sec">
      <h2>{title}</h2>
      {children}
    </div>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => <p className="empty">{children}</p>;

export function NotFound({ what, back, label }: { what: string; back: string; label: string }) {
  return (
    <>
      <PageHeader title={`${what} not found`} />
      <Empty>
        It may have been deleted. <a href={`#${back}`}>{label}</a>
      </Empty>
    </>
  );
}
