/** 1 troy ounce dalam gram. Acuan harga XAU dunia memakai satuan ini. */
export const TROY_OUNCE_GRAMS = 31.1034768;

/**
 * Selisih toko terhadap acuan spot.
 * Harga jual (anak beli) = spot + delta, harga beli (anak jual) = spot − delta.
 */
export const MARKET_SPREAD_RATIO = 0.02;

export type MarketEnergyPrices = {
  sellPriceEnergy: number;
  buyPriceEnergy: number;
};

/**
 * Energi per 1 gram = rupiah per gram ÷ kurs keluarga (rupiah per 1 ⚡), dibulatkan ke bawah.
 * Konsep v2 · K1: kurs ditetapkan ortu, bukan lagi "÷ 1000" yang ditanam di kode.
 */
export function energyPerGramFromIdr(idrPerGram: number, energyRateIdr: number): number {
  if (
    !(idrPerGram > 0) ||
    !(energyRateIdr > 0) ||
    !Number.isFinite(idrPerGram) ||
    !Number.isFinite(energyRateIdr)
  ) {
    return 0;
  }
  return Math.floor(idrPerGram / energyRateIdr);
}

/** Harga emas keluarga dari acuan rupiah per gram dan kurs keluarga. */
export function goldEnergyPricesFromIdr(
  idrPerGram: number,
  energyRateIdr: number,
): MarketEnergyPrices & { spotEnergy: number } {
  const spotEnergy = energyPerGramFromIdr(idrPerGram, energyRateIdr);
  return { spotEnergy, ...marketEnergyPrices(spotEnergy) };
}

/** Harga toko dari acuan spot, dengan jaminan harga beli anak lebih rendah dari harga jual. */
export function marketEnergyPrices(spotEnergy: number): MarketEnergyPrices {
  const spot = Math.floor(spotEnergy);
  if (!(spot >= 1)) {
    return { sellPriceEnergy: 2, buyPriceEnergy: 1 };
  }

  const delta = Math.max(1, Math.round(spot * MARKET_SPREAD_RATIO));
  const sellPriceEnergy = spot + delta;
  let buyPriceEnergy = spot - delta;
  if (buyPriceEnergy < 1) buyPriceEnergy = 1;
  if (buyPriceEnergy >= sellPriceEnergy) buyPriceEnergy = sellPriceEnergy - 1;

  return { sellPriceEnergy, buyPriceEnergy };
}
