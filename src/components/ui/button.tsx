import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** The base look lives in styles/base.css; variants add to it. */
const button = cva('', {
  variants: {
    variant: { outline: '', primary: 'main', text: 'text', danger: 'del', row: 'open' },
  },
  defaultVariants: { variant: 'outline' },
});

type ButtonProps = ComponentProps<'button'> & VariantProps<typeof button> & { asChild?: boolean };

export function Button({ variant, className, asChild, type = 'button', ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp
      className={cn(button({ variant }), className) || undefined}
      {...(asChild ? {} : { type })}
      {...props}
    />
  );
}
