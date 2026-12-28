import { useEffect, useState } from 'react';

const KEY = 'kommandobeschluss-live-vorschau';

/** Live-Vorschau ein/aus – Einstellung bleibt im Browser gespeichert */
export function useVorschauAnzeige(): [boolean, (v: boolean) => void] {
  const [an, setAn] = useState<boolean>(() => {
    try {
      const v = localStorage.getItem(KEY);
      return v === null ? window.innerWidth >= 1024 : v === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(KEY, an ? '1' : '0');
    } catch {
      /* ignorieren */
    }
  }, [an]);
  return [an, setAn];
}
