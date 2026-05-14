"use strict";

const DEFAULT_SETTINGS = {
  usdRate: 150,
  gbpRate: 200,
  yahooShip: 630,
  ebayIntlShip: 4297,
  ebayUsShipRate: 100,
  payPalRateUS: 0.20,
  payPalFixUS: 0.30,
  listingRate: 0.10,
  listingFix: 17.69,
  fxFeeUS: 0.02,
  payPalRateUK: 0.19,
  payPalFixUK: 0.30,
  fxFeeUK: 0.025,
  yahooFeeRate: 0.10,
  yahooAddon: 960,
  mercariFeeRate: 0.10,
};

const PLATFORMS = [
  { key: "ebay",    label: "eBay",     currency: "USD", sellField: "sellUSD" },
  { key: "ebayUK",  label: "eBay UK",  currency: "GBP", sellField: "sellGBP" },
  { key: "yahoo",   label: "ヤフオク",   currency: "JPY", sellField: "sellYahoo" },
  { key: "mercari", label: "メルカリ",   currency: "JPY", sellField: "sellMercari" },
];

function calcEbay(input, s) {
  const sell = input.sellUSD;
  const gross = sell + s.ebayUsShipRate;
  const payPal = gross * s.payPalRateUS + s.payPalFixUS;
  const afterPayPal = gross - payPal;
  const yen = afterPayPal * (s.usdRate * (1 - s.fxFeeUS));
  const listing = (sell * s.listingRate + s.listingFix) * s.usdRate;
  return yen - input.cost - s.ebayIntlShip - listing;
}

function calcEbayUK(input, s) {
  const sell = input.sellGBP;
  const payPal = sell * s.payPalRateUK + s.payPalFixUK;
  const afterPayPal = sell - payPal;
  const yen = afterPayPal * (s.gbpRate * (1 - s.fxFeeUK));
  return yen - input.cost - s.ebayIntlShip;
}

function calcYahoo(input, s) {
  const sell = input.sellYahoo;
  return (sell + s.yahooAddon) - (sell * s.yahooFeeRate) - input.cost - s.yahooShip;
}

function calcMercari(input, s) {
  const sell = input.sellMercari;
  return sell - (sell * s.mercariFeeRate) - input.cost - s.yahooShip;
}

function calcAll(input, settings) {
  const s = { ...DEFAULT_SETTINGS, ...settings };
  const has = (v) => Number.isFinite(v) && v > 0;
  const cost = input.cost;
  const costValid = has(cost);

  const calcs = {
    ebay:    has(input.sellUSD)     ? calcEbay(input, s)    : null,
    ebayUK:  has(input.sellGBP)     ? calcEbayUK(input, s)  : null,
    yahoo:   has(input.sellYahoo)   ? calcYahoo(input, s)   : null,
    mercari: has(input.sellMercari) ? calcMercari(input, s) : null,
  };

  return PLATFORMS.map((p) => {
    const profit = calcs[p.key];
    const margin = (profit !== null && costValid) ? (profit / cost) * 100 : null;
    return { ...p, profit, margin };
  });
}

function findBest(results) {
  let best = null;
  for (const r of results) {
    if (r.profit === null) continue;
    if (best === null || r.profit > best.profit) best = r;
  }
  return best;
}

if (typeof window !== "undefined") {
  window.Profit = { DEFAULT_SETTINGS, PLATFORMS, calcAll, findBest };
}
