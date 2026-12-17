import { useCallback, useEffect, useState } from 'react';
import { scopedAmount, ScopeLine, ScopeRule } from './scopedDiscount';
import { isPromoActive } from '../config/promo';

/*
 * Kod rabatowy po stronie przeglądarki – tylko PODGLĄD (koszyk i kasa).
 * Lista kodów i ostateczne naliczenie rabatu są na serwerze (server/discounts.ts, /api/checkout).
 * Zastosowany kod pamiętamy w sessionStorage, żeby przechodził z koszyka do kasy.
 */

export interface AppliedDiscount {
  code: string;
  percent: number;
  minSubtotal: number;
  firstOrderOnly: boolean;
  /** kod tylko na wybrane produkty (np. 10% na legginsy) – procent liczony od tych produktów */
  only?: ScopeRule;
}

const KEY = 'oct-discount';
const EVT = 'oct:discount';

const read = (): AppliedDiscount | null => {
  try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch { return null; }
};
const write = (d: AppliedDiscount | null) => {
  try { d ? sessionStorage.setItem(KEY, JSON.stringify(d)) : sessionStorage.removeItem(KEY); } catch {}
  try { window.dispatchEvent(new Event(EVT)); } catch {}
};

export const clearDiscount = () => write(null);

export function useDiscount(subtotal: number, lang: string, cart: ScopeLine[] = []) {
  const [applied, setApplied] = useState<AppliedDiscount | null>(read);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const on = () => setApplied(read());
    window.addEventListener(EVT, on);
    return () => window.removeEventListener(EVT, on);
  }, []);

  const belowMin = !!applied && subtotal < applied.minSubtotal;
  // w czasie promocji świątecznej kody się nie łączą – rabat z kodu wynosi 0
  const amount = !applied || belowMin || isPromoActive() ? 0 : applied.only ? scopedAmount(applied.only, applied.percent, cart) : Math.round(subtotal * applied.percent) / 100;
  /** kod na wybrane produkty jest wpisany, ale w koszyku nie ma tych produktów */
  const scopeMissing = !!applied?.only && amount <= 0;

  const apply = useCallback(
    async (raw: string) => {
      const code = raw.trim();
      if (!code) return false;
      setBusy(true);
      setError('');
      try {
        const r = await fetch('/api/discount', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, subtotal, lang }),
        });
        const d = await r.json().catch(() => null);
        // brak poprawnej odpowiedzi serwera – pokaż numer błędu, żeby łatwo znaleźć przyczynę
        if (!r.ok || !d) throw new Error(`HTTP ${r.status}${d ? '' : ' (geen JSON)'}`);
        if (!d.ok) { setError(d.error || ''); return false; }
        write({ code: d.code, percent: d.percent, minSubtotal: d.minSubtotal, firstOrderOnly: !!d.firstOrderOnly, only: d.only || undefined });
        return true;
      } catch (e: any) {
        const info = e?.message ? ` [${e.message}]` : ' [offline]';
        setError((lang === 'pl' ? 'Nie udało się sprawdzić kodu. Spróbuj ponownie.' : lang === 'en' ? 'Could not check the code. Please try again.' : 'De code kon niet worden gecontroleerd. Probeer het opnieuw.') + info);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [subtotal, lang]
  );

  const remove = useCallback(() => { setError(''); write(null); }, []);

  return { applied, amount, belowMin, scopeMissing, error, setError, busy, apply, remove };
}
