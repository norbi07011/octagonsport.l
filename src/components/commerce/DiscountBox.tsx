import React, { useState } from 'react';
import { Check, Loader2, Tag, X } from 'lucide-react';
import { formatEur } from '../../config/shipping';
import type { useDiscount } from '../../lib/discount';
import { isPromoActive, XMAS_PROMO } from '../../config/promo';

type D = ReturnType<typeof useDiscount>;

/** Pole „Kortingscode” – wspólne dla koszyka i kasy. */
export const DiscountBox: React.FC<{ d: D; lang: string }> = ({ d, lang }) => {
  const [input, setInput] = useState('');
  const tr = (nl: string, en: string, pl: string) => (lang === 'pl' ? pl : lang === 'en' ? en : nl);

  // Promocja świąteczna: zamiast pola na kod pokazujemy, że rabat jest już w cenach
  if (isPromoActive()) {
    return (
      <div className="border border-[#D71920]/50 bg-[#D71920]/10 px-3 py-2.5">
        <p className="flex items-center gap-2 font-condensed text-sm font-bold uppercase tracking-wider text-white">
          <Tag className="h-4 w-4 shrink-0 text-[#D71920]" />
          {tr(`Kerstactie · −${XMAS_PROMO.PERCENT}% op alles`, `Christmas sale · −${XMAS_PROMO.PERCENT}% on everything`, `Promocja świąteczna · −${XMAS_PROMO.PERCENT}% na wszystko`)}
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-neutral-300">
          {tr('De korting is al verwerkt in de prijzen. Kortingscodes zijn tijdens de actie niet te combineren.', 'The discount is already included in the prices. Discount codes can’t be combined during the sale.', 'Rabat jest już w cenach. Kody rabatowe nie łączą się z promocją.')}
        </p>
      </div>
    );
  }

  if (d.applied) {
    const warn = d.belowMin || d.scopeMissing;
    const only = d.applied.only;
    const leggings = only?.subcategory === 'leggings';
    const scopeLabel = only ? (leggings ? tr(' op leggings', ' on leggings', ' na legginsy') : tr(' op actieproducten', ' on selected products', ' na wybrane produkty')) : '';
    return (
      <div className="oct-rise">
        <div className={`flex items-center justify-between gap-2 border px-3 py-2.5 text-xs ${warn ? 'border-amber-500/40 bg-amber-500/10' : 'border-emerald-700/60 bg-emerald-950/30'}`}>
          <span className={`flex min-w-0 items-center gap-2 font-mono ${warn ? 'text-amber-200' : 'text-emerald-300'}`}>
            <Check className="h-4 w-4 shrink-0" />
            <span className="truncate">
              <strong>{d.applied.code}</strong> · -{d.applied.percent}%{scopeLabel}{d.amount > 0 ? ` (-${formatEur(d.amount)})` : ''}
            </span>
          </span>
          <button type="button" onClick={d.remove} aria-label={tr('Code verwijderen', 'Remove code', 'Usuń kod')} className="shrink-0 text-neutral-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
        {d.belowMin && (
          <p className="mt-1.5 text-[11px] text-amber-200">
            {tr(`Geldt vanaf ${formatEur(d.applied.minSubtotal)} aan producten.`, `Applies from ${formatEur(d.applied.minSubtotal)} in products.`, `Działa od ${formatEur(d.applied.minSubtotal)} za produkty.`)}
          </p>
        )}
        {d.scopeMissing && (
          <p className="mt-1.5 text-[11px] text-amber-200">
            {leggings
              ? tr('Deze code geldt alleen voor leggings – voeg leggings toe aan je winkelwagen.', 'This code only applies to leggings – add leggings to your cart.', 'Ten kod działa tylko na legginsy – dodaj legginsy do koszyka.')
              : tr('Deze code geldt alleen voor actieproducten.', 'This code only applies to selected products.', 'Ten kod działa tylko na wybrane produkty.')}
          </p>
        )}
        {d.applied.firstOrderOnly && !d.belowMin && (
          <p className="mt-1.5 text-[11px] text-neutral-500">{tr('Alleen geldig bij je eerste bestelling.', 'Only valid on your first order.', 'Tylko przy pierwszym zamówieniu.')}</p>
        )}
      </div>
    );
  }

  return (
    <div>
      <label htmlFor="oct-code" className="mb-1.5 flex items-center gap-1.5 text-[11px] font-mono uppercase text-neutral-300">
        <Tag className="h-3.5 w-3.5 text-[#D71920]" /> {tr('Kortingscode', 'Discount code', 'Kod rabatowy')}
      </label>
      <form
        className="flex gap-2"
        onSubmit={async e => {
          e.preventDefault();
          if (await d.apply(input)) setInput('');
        }}
      >
        <input
          id="oct-code"
          value={input}
          onChange={e => { setInput(e.target.value); if (d.error) d.setError(''); }}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          placeholder={tr('Voer je code in', 'Enter your code', 'Wpisz kod')}
          className="min-w-0 flex-1 border border-neutral-700 bg-[#141414] px-3 py-2.5 font-mono text-xs uppercase text-white placeholder:normal-case placeholder:text-neutral-600 focus:border-[#D71920] focus:outline-none"
        />
        <button
          type="submit"
          disabled={d.busy || !input.trim()}
          className="flex shrink-0 items-center gap-1.5 bg-neutral-800 px-4 py-2.5 font-condensed text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#D71920] disabled:opacity-50"
        >
          {d.busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} {tr('Toepassen', 'Apply', 'Zastosuj')}
        </button>
      </form>
      {d.error && <p className="mt-1.5 text-[11px] text-[#ff5a62]">{d.error}</p>}
    </div>
  );
};
