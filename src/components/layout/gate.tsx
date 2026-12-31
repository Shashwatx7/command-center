import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { DecodedText } from '@/components/effects/decoded-text';
import { Button } from '@/components/ui/button';
import { signIn } from '@/lib/cloud/session';
import type { Phase } from '@/store/planner';

const MESSAGE: Partial<Record<Phase, ReactNode>> = {
  opening: <p className="dim">Opening your planner…</p>,
  unreachable: <p>The planner could not connect. Check your internet, then reload the page.</p>,
  'signed-out': (
    <>
      <p className="dim">Sign in to open your planner. Your data stays private to your account.</p>
      <Button variant="primary" onClick={() => void signIn()}>
        Sign in with Google
      </Button>
    </>
  ),
};

/** The opening and sign-in screen. */
export function Gate({ phase }: { phase: Phase }) {
  return (
    <main className="max-w-none! py-0!">
      <section className="gate">
        <motion.img
          src="/icon.svg"
          alt=""
          width={64}
          height={64}
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 16 }}
        />
        <h1>
          <DecodedText text="Command center" />
        </h1>
        {MESSAGE[phase]}
      </section>
    </main>
  );
}
