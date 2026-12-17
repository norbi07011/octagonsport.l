// Kody rabatowe – TYLKO na serwerze (nie trafiają do kodu strony, więc nie da się ich podejrzeć).
// Żeby dodać / wyłączyć kod: zmień listę poniżej i wypchnij do GitHub (Netlify przebuduje sklep).
//   percent        – rabat w % od wartości PRODUKTÓW (wysyłka zawsze w pełnej cenie, kod jej nie obniża)
//   minSubtotal    – minimalna wartość produktów (€), 0 = brak minimum
//   firstOrderOnly – tylko dla klientów, którzy jeszcze nic nie kupili w tym sklepie (sprawdzane po e-mailu w Mollie)
//   active         – false = kod wyłączony
//   partner        – czyj to kod (pokazywane w panelu /beheer → zakładka „Kody”)
//   only           – kod tylko na wybrane produkty: procent liczony wyłącznie od produktów z tej podkategorii
import { mollie, round2 } from './shared';
import { isPromoActive } from '../src/config/promo';
import { scopedAmount, ScopeLine, ScopeRule } from '../src/lib/scopedDiscount';

export interface DiscountCode {
  code: string;
  percent: number;
  minSubtotal: number;
  firstOrderOnly?: boolean;
  active: boolean;
  partner?: string;
  only?: ScopeRule;
}

export const DISCOUNT_CODES: DiscountCode[] = [
  // Kody partnerów: % od wartości produktów, bez minimum i bez innych warunków.
  // (do 6.12.2026 rabat liczył się też od wysyłki – zmienione na prośbę właściciela)
  { code: 'DJZIBI', percent: 20, minSubtotal: 0, active: true, partner: 'DJ Zibi' }, // od 6.12.2026: 20% (wcześniej 10%)
  { code: 'BALAGANKUBA', percent: 10, minSubtotal: 0, active: true, partner: 'Bałagan Team – Kuba' },
  { code: 'RS6', percent: 10, minSubtotal: 0, active: true, partner: '' },
  { code: 'KICKDOMINIK5', percent: 10, minSubtotal: 0, active: true, partner: 'Dominik (kickboks)' },
  { code: 'MIRO_SW', percent: 10, minSubtotal: 0, active: true, partner: 'Trener Miro (@trener_miro_sw)' },
  { code: 'HIGHKICK', percent: 10, minSubtotal: 0, active: true, partner: 'Highkick' },
  { code: 'SLAVIA_FIGHT', percent: 10, minSubtotal: 0, active: true, partner: 'Slavia Fight' },
  { code: 'ERYCZEK20', percent: 10, minSubtotal: 0, active: true, partner: 'Eryczek' },
  { code: 'ODZERADOTAJLANDII', percent: 15, minSubtotal: 0, active: true, partner: 'Od Zera Do Tajlandii (@odzera_do_tajlandii)' },
  { code: 'SUPLEX', percent: 15, minSubtotal: 0, active: true, partner: 'Suplex Fight Club (@suplex_antwerpen)' },
  // Kody ogólne sklepu – % od wartości produktów, bez minimum.
  // (kody z Black Friday – OCTAGON20, SUMMER30, LEGGINS2 – usunięte 6.12.2026)
  { code: 'SANTA', percent: 20, minSubtotal: 0, active: true, partner: '' },
];

export const normalizeCode = (raw: unknown) => String(raw || '').trim().toUpperCase().replace(/\s+/g, '').slice(0, 40);

export type DiscountCheck =
  | { ok: true; code: string; percent: number; amount: number; minSubtotal: number; firstOrderOnly: boolean; only?: ScopeRule }
  | { ok: false; reason: 'unknown' | 'min' | 'used' | 'scope' | 'promo'; minSubtotal?: number; only?: ScopeRule };

/** Czy ten e-mail ma już opłacone zamówienie (przegląda ostatnie płatności w Mollie). */
export async function hasPaidBefore(email: string): Promise<boolean> {
  const target = email.trim().toLowerCase();
  if (!target) return false;
  let path: string | null = '/payments?limit=250';
  for (let page = 0; path && page < 8; page++) {
    const data: any = await mollie(path);
    for (const p of data?._embedded?.payments || []) {
      if (p.status !== 'paid' && p.status !== 'authorized') continue;
      const mail = String(p.shippingAddress?.email || p.billingAddress?.email || p.billingEmail || '').toLowerCase();
      if (mail === target) return true;
    }
    const next: string | undefined = data?._links?.next?.href;
    path = next ? next.replace(/^https:\/\/api\.mollie\.com\/v2/, '') : null;
  }
  return false;
}

/**
 * Sprawdza kod dla danej wartości produktów. E-mail podaj, gdy trzeba sprawdzić „tylko pierwsze zamówienie”.
 * Koszyk podaj przy płatności: kod „na wybrane produkty” liczy rabat z koszyka i bez tych produktów jest odrzucany.
 * Bez koszyka (podgląd) taki kod jest przyjmowany z kwotą 0 – kwotę liczy wtedy przeglądarka.
 */
export async function checkDiscount(raw: unknown, subtotal: number, email?: string, cart?: ScopeLine[]): Promise<DiscountCheck> {
  // porównujemy same litery i cyfry: „miro sw”, „MIROSW”, „Miro-SW” = MIRO_SW
  const key = normalizeCode(raw).replace(/[^A-Z0-9]/g, '');
  const d = key ? DISCOUNT_CODES.find(c => c.active && c.code.replace(/[^A-Z0-9]/g, '') === key) : undefined;
  if (!d) return { ok: false, reason: 'unknown' };
  // w czasie promocji świątecznej (−30% na wszystko) kody się z nią nie łączą
  if (isPromoActive()) return { ok: false, reason: 'promo' };
  if (subtotal < d.minSubtotal) return { ok: false, reason: 'min', minSubtotal: d.minSubtotal };
  if (d.firstOrderOnly && email && (await hasPaidBefore(email))) return { ok: false, reason: 'used' };
  if (d.only) {
    const amount = cart ? scopedAmount(d.only, d.percent, cart) : 0;
    if (cart && amount <= 0) return { ok: false, reason: 'scope', only: d.only };
    return { ok: true, code: d.code, percent: d.percent, amount, minSubtotal: d.minSubtotal, firstOrderOnly: !!d.firstOrderOnly, only: d.only };
  }
  return { ok: true, code: d.code, percent: d.percent, amount: round2((subtotal * d.percent) / 100), minSubtotal: d.minSubtotal, firstOrderOnly: !!d.firstOrderOnly };
}

/** Czyj to kod (do panelu i maili). */
export const partnerOf = (code: string) => DISCOUNT_CODES.find(c => c.code === code)?.partner || '';
