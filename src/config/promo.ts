// =====================================================================
// Promocja świąteczna – automatyczne −30% na WSZYSTKIE produkty.
//
// Jak to działa:
//  • dopóki promocja trwa, każdy produkt ma cenę obniżoną o PERCENT, a stara cena
//    jest pokazywana jako przekreślona (src/data/products.ts);
//  • wysyłka nie jest objęta promocją (zawsze pełna cena);
//  • kody rabatowe NIE łączą się z promocją – w czasie jej trwania są wyłączone;
//  • po END_AT ceny same wracają do normalnych, licznik znika – nie trzeba nic wdrażać.
//
// Żeby zmienić termin lub wysokość: popraw stałe poniżej i wypchnij do GitHub.
// Żeby wyłączyć promocję wcześniej: ustaw ENABLED na false.
// (Te same wartości są w scripts/seo/prerender.mjs – tam też trzeba je zmienić.)
// =====================================================================

export const XMAS_PROMO = {
  ENABLED: true,
  PERCENT: 30,
  /** Koniec promocji: 27 grudnia 2026, 23:59:59 czasu holenderskiego (= 28.12 00:00 CET). */
  END_AT: Date.UTC(2026, 11, 27, 23, 0, 0),
};

export const isPromoActive = (now: number = Date.now()) => XMAS_PROMO.ENABLED && now < XMAS_PROMO.END_AT;

/** Cena po rabacie promocyjnym, zaokrąglona do centa (49,99 → 34,99). */
export const promoPrice = (base: number) => Math.round(base * (100 - XMAS_PROMO.PERCENT)) / 100;
