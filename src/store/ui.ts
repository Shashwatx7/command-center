import { create } from 'zustand';
import { today, type IsoDate } from '@/lib/dates';
import { readLocal, writeLocal } from '@/lib/storage';
import type { Kind } from '@/lib/types';

export const WIDE = 1180;

export type DialogState =
  | { type: 'form'; kind: Kind; id?: string; preset: Record<string, string> }
  | { type: 'topic'; track: string; topic: string }
  | { type: 'restore' };

interface Toast {
  key: number;
  text: string;
  undo?: () => void;
}

interface UiState {
  dialog: DialogState | null;
  toast: Toast | null;
  dock: boolean;
  /** calendar: the month on show and the chosen day */
  month: string;
  day: IsoDate;
}

export const useUi = create<UiState>(() => ({
  dialog: null,
  toast: null,
  dock: typeof window !== 'undefined' && innerWidth >= WIDE && readLocal('cc-dock', true),
  month: today().slice(0, 7),
  day: today(),
}));

let toastTimer: ReturnType<typeof setTimeout>;
let toastKey = 0;
export function toast(text: string, undo?: () => void) {
  clearTimeout(toastTimer);
  useUi.setState({ toast: { key: ++toastKey, text, undo } });
  toastTimer = setTimeout(hideToast, 7000);
}
export const hideToast = () => useUi.setState({ toast: null });

export const openForm = (kind: Kind, preset: Record<string, string> = {}) =>
  useUi.setState({ dialog: { type: 'form', kind, preset } });
export const openEdit = (kind: Kind, id: string) =>
  useUi.setState({ dialog: { type: 'form', kind, id, preset: {} } });
export const openDialog = (dialog: DialogState) => useUi.setState({ dialog });
export const closeDialog = () => useUi.setState({ dialog: null });

/** `byUser` remembers the choice and moves focus; moving between pages does neither. */
export function setDock(open: boolean, byUser = false) {
  useUi.setState({ dock: open });
  if (!byUser) return;
  if (innerWidth >= WIDE) writeLocal('cc-dock', open);
  requestAnimationFrame(() =>
    document.getElementById(open ? 'dock-input' : 'dock-button')?.focus({ preventScroll: true }),
  );
}

export const showDay = (day: IsoDate) => useUi.setState({ day, month: day.slice(0, 7) });
