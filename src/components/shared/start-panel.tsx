import type { ReactNode } from 'react';

/** Shown instead of an empty page: what the page is for and how to begin. */
export function StartPanel({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <section className="start">
      <h2>{title}</h2>
      <p>{text}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  );
}
