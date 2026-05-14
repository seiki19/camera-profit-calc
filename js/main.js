"use strict";

const INPUT_KEYS = ["cost", "sellUSD", "sellGBP", "sellYahoo", "sellMercari"];
const DRAFT_KEY = "profit-calc:draft:v1";

const yenFmt = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 0 });
const yenDecFmt = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 2 });
const pctFmt = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 1, minimumFractionDigits: 1 });

function parseNum(v) {
  if (v === null || v === undefined) return NaN;
  const cleaned = String(v).replace(/[,\s]/g, "");
  if (cleaned === "") return NaN;
  return Number(cleaned);
}

function readInputs() {
  const obj = {};
  for (const k of INPUT_KEYS) {
    obj[k] = parseNum(document.getElementById(k).value);
  }
  return obj;
}

function buildCalcInput(raw) {
  return {
    cost: raw.cost,
    sellUSD: raw.sellUSD,
    sellGBP: raw.sellGBP,
    sellYahoo: raw.sellYahoo,
    sellMercari: raw.sellMercari,
  };
}

function fmtProfit(v) {
  if (v === null || !Number.isFinite(v)) return "—";
  const rounded = Math.round(v * 100) / 100;
  return (rounded >= 0 ? "" : "−") + yenDecFmt.format(Math.abs(rounded)) + " 円";
}

function fmtMargin(v) {
  if (v === null || !Number.isFinite(v)) return "—";
  return (v >= 0 ? "+" : "−") + pctFmt.format(Math.abs(v)) + "%";
}

function render(results) {
  const root = document.getElementById("results");
  const best = window.Profit.findBest(results);
  const bestKey = best ? best.key : null;

  const html = results.map((r) => {
    const hasData = r.profit !== null;
    const isProfit = hasData && r.profit >= 0;
    const isBest = bestKey === r.key && hasData && r.profit > 0;
    const classes = [
      "result-card",
      `badge-${r.key.toLowerCase()}`,
      hasData ? (isProfit ? "is-profit" : "is-loss") : "is-empty",
      isBest ? "is-best" : "",
    ].filter(Boolean).join(" ");

    return `
      <article class="${classes}">
        ${isBest ? '<span class="best-badge">👑 最高利益</span>' : ""}
        <header class="result-head">
          <span class="badge badge-${r.key}">${r.label}</span>
          <span class="currency">${r.currency}</span>
        </header>
        <div class="profit">${fmtProfit(r.profit)}</div>
        <div class="margin">利益率 <strong>${fmtMargin(r.margin)}</strong></div>
      </article>
    `;
  }).join("");

  root.innerHTML = html;
}

function recalc() {
  const raw = readInputs();
  const input = buildCalcInput(raw);
  const settings = window.Store.loadSettings();
  const results = window.Profit.calcAll(input, settings);
  render(results);
  saveDraft(raw);
}

function saveDraft(raw) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(raw));
  } catch {}
}

function loadDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function restoreDraft() {
  const draft = loadDraft();
  if (!draft) return;
  for (const k of INPUT_KEYS) {
    const v = draft[k];
    if (Number.isFinite(v)) document.getElementById(k).value = v;
  }
}

function clearAll() {
  for (const k of INPUT_KEYS) document.getElementById(k).value = "";
  localStorage.removeItem(DRAFT_KEY);
  recalc();
  document.getElementById("cost").focus();
}

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => t.classList.remove("show"), 1800);
}

function saveToHistory() {
  const raw = readInputs();
  if (!Number.isFinite(raw.cost) || raw.cost <= 0) {
    showToast("仕入価格を入力してください");
    return;
  }
  const input = buildCalcInput(raw);
  const settings = window.Store.loadSettings();
  const results = window.Profit.calcAll(input, settings);
  const best = window.Profit.findBest(results);
  window.Store.pushHistory({
    input,
    settings,
    results: results.map(({ key, label, profit, margin }) => ({ key, label, profit, margin })),
    best: best ? best.key : null,
  });
  showToast("履歴に保存しました");
}

function init() {
  for (const k of INPUT_KEYS) {
    const el = document.getElementById(k);
    el.addEventListener("input", recalc);
  }
  document.getElementById("clearBtn").addEventListener("click", clearAll);
  document.getElementById("saveBtn").addEventListener("click", saveToHistory);
  restoreDraft();
  recalc();
}

document.addEventListener("DOMContentLoaded", init);
