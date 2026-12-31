import { useSyncExternalStore } from 'react';
import { today } from './dates';

const everySecond = (f: () => void) => {
  const t = setInterval(f, 1000);
  document.addEventListener('visibilitychange', f);
  return () => {
    clearInterval(t);
    document.removeEventListener('visibilitychange', f);
  };
};

/** Re-renders the component when the minute changes. */
export const useMinute = () =>
  useSyncExternalStore(everySecond, () => Math.floor(Date.now() / 60_000));

/** Today's date; re-renders at midnight, so lists move on by themselves. */
export const useToday = () => useSyncExternalStore(everySecond, today);

export const useClock = () =>
  useSyncExternalStore(everySecond, () => new Date().toLocaleTimeString('en-GB'));
