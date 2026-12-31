import { Children, Fragment, type ReactNode } from 'react';

/** Puts " · " between its children, skipping the empty ones. */
export function Dots({ children }: { children: ReactNode }) {
  return Children.toArray(children)
    .filter((c) => c !== '')
    .map((c, i) => (
      <Fragment key={i}>
        {i > 0 && ' · '}
        {c}
      </Fragment>
    ));
}
