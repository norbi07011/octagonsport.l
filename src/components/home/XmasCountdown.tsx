import React, { useEffect, useState } from 'react';
import { ArrowRight, Gift } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { isPromoActive, XMAS_PROMO } from '../../config/promo';

/** Ile zostało do końca promocji (odświeżane co sekundę); null, gdy promocja nie trwa. */
const useCountdown = () => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (!isPromoActive(now)) return null;
  const left = Math.max(0, XMAS_PROMO.END_AT - now);
  return {
    days: Math.floor(left / 86_400_000),
    hours: Math.floor(left / 3_600_000) % 24,
    minutes: Math.floor(left / 60_000) % 60,
    seconds: Math.floor(left / 1000) % 60,
  };
};

const pad = (n: number) => String(n).padStart(2, '0');

const useTr = () => {
  const { language } = useStore();
  return (nl: string, en: string, pl: string) => (language === 'pl' ? pl : language === 'en' ? en : nl);
};

/**
 * Wielki licznik promocji świątecznej na stronie głównej.
 * Znika sam, gdy promocja się skończy (src/config/promo.ts).
 */
export const XmasCountdown: React.FC = () => {
  const { navigate } = useStore();
  const tr = useTr();
  const left = useCountdown();
  if (!left) return null;

  const units: [number, string][] = [
    [left.days, tr('dagen', 'days', 'dni')],
    [left.hours, tr('uur', 'hours', 'godz.')],
    [left.minutes, tr('min', 'min', 'min')],
    [left.seconds, tr('sec', 'sec', 'sek')],
  ];

  return (
    <section
      aria-label={tr('Kerstactie', 'Christmas sale', 'Promocja świąteczna')}
      className="relative overflow-hidden border-b border-[#D71920]/40 bg-[#070707]"
    >
      {/* tło: czerwona poświata + delikatne „płatki śniegu” */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse 70% 90% at 50% 0%, rgba(215,25,32,.32), transparent 70%)' }} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'radial-gradient(circle, rgba(255,255,255,.9) 1px, transparent 1.6px), radial-gradient(circle, rgba(255,255,255,.55) 1px, transparent 1.4px)',
          backgroundSize: '140px 140px, 90px 90px',
          backgroundPosition: '20px 30px, 60px 10px',
        }}
      />

      <div className="relative mx-auto flex max-w-7xl flex-col items-center px-4 py-10 text-center sm:px-6 sm:py-14">
        <p className="flex items-center gap-2 border border-[#D71920] bg-[#D71920]/15 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.25em] text-white">
          <Gift className="h-3.5 w-3.5 text-[#ff5a62]" />
          {tr('Kerstactie · t/m 27 december', 'Christmas sale · until 27 December', 'Promocja świąteczna · do 27 grudnia')}
        </p>

        <h2 className="mt-4 font-bebas leading-[0.85] tracking-wide text-white">
          <span className="block text-[5.5rem] text-[#D71920] sm:text-[9rem] lg:text-[11rem]">−{XMAS_PROMO.PERCENT}%</span>
          <span className="block text-4xl sm:text-6xl lg:text-7xl">{tr('OP ALLES', 'ON EVERYTHING', 'NA WSZYSTKO')}</span>
        </h2>

        {/* zegar */}
        <div role="timer" aria-live="off" className="mt-8 grid w-full max-w-3xl grid-cols-4 gap-2 sm:gap-4">
          {units.map(([value, label]) => (
            <div key={label} className="border border-neutral-700 bg-[#101010]/90 px-1 py-3 shadow-[0_0_40px_-12px_rgba(215,25,32,.8)] sm:py-5">
              <span className="block font-bebas text-6xl leading-none tabular-nums text-white sm:text-8xl lg:text-9xl">{pad(value)}</span>
              <span className="mt-1 block font-condensed text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-400 sm:text-sm">{label}</span>
            </div>
          ))}
        </div>

        <p className="mt-6 max-w-2xl text-sm leading-relaxed text-neutral-300 sm:text-base">
          {tr(
            `Elk product is nu ${XMAS_PROMO.PERCENT}% goedkoper. De korting is al verwerkt in alle prijzen – geen code nodig. Geldig t/m 27 december 23:59.`,
            `Every product is now ${XMAS_PROMO.PERCENT}% cheaper. The discount is already included in all prices – no code needed. Valid until 27 December, 23:59.`,
            `Każdy produkt jest teraz ${XMAS_PROMO.PERCENT}% taniej. Rabat jest już w cenach – nie trzeba żadnego kodu. Ważne do 27 grudnia, 23:59.`
          )}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => navigate('/category/fight-gear')}
            className="flex cursor-pointer items-center gap-2 bg-[#D71920] px-7 py-3.5 font-condensed text-sm font-bold uppercase tracking-[0.15em] text-white transition-colors hover:bg-[#b3141a]"
          >
            {tr('Shop fight gear', 'Shop fight gear', 'Kup sprzęt')} <ArrowRight className="h-4 w-4" />
          </button>
          <button
            onClick={() => navigate('/nieuw')}
            className="cursor-pointer border border-neutral-600 px-7 py-3.5 font-condensed text-sm font-bold uppercase tracking-[0.15em] text-white transition-colors hover:border-white"
          >
            {tr('Nieuwe collectie', 'New collection', 'Nowości')}
          </button>
        </div>
      </div>
    </section>
  );
};

/** Wąski pasek z licznikiem na pozostałych stronach sklepu (produkty, koszyk, kasa…). */
export const XmasStrip: React.FC = () => {
  const tr = useTr();
  const left = useCountdown();
  if (!left) return null;
  return (
    <div className="border-b border-[#D71920]/50 bg-[#D71920] px-3 py-2 text-center text-white">
      <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 font-condensed text-sm font-bold uppercase tracking-wider sm:text-base">
        <span className="flex items-center gap-1.5">
          <Gift className="h-4 w-4" />
          {tr(`Kerstactie: −${XMAS_PROMO.PERCENT}% op alles`, `Christmas sale: −${XMAS_PROMO.PERCENT}% on everything`, `Promocja świąteczna: −${XMAS_PROMO.PERCENT}% na wszystko`)}
        </span>
        <span role="timer" aria-live="off" className="font-mono text-sm tabular-nums sm:text-base">
          {left.days}{tr('d', 'd', 'd')} {pad(left.hours)}:{pad(left.minutes)}:{pad(left.seconds)}
        </span>
      </p>
    </div>
  );
};
