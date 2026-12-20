import { useEffect, useState } from 'react';

// Tiny app-wide toast, so a modal screen can leave a friendly line on the home screen after it closes.
type Listener = (text: string) => void;
const listeners = new Set<Listener>();

export function showToast(text: string) {
  listeners.forEach((l) => l(text));
}

/** Latest toast text, cleared after `ms`. */
export function useToast(ms = 3200): [string | null, (text: string) => void] {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    const l: Listener = (t) => setText(t);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  useEffect(() => {
    if (!text) return;
    const t = setTimeout(() => setText(null), ms);
    return () => clearTimeout(t);
  }, [text, ms]);
  return [text, showToast];
}
