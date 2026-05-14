"use strict";

const yenDecFmt = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 2 });
const yenIntFmt = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 0 });
const pctFmt = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const dtFmt = new Intl.DateTimeFormat("ja-JP", {
  year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit",
});

function fmtProfit(v) {
  if (v === null || !Number.isFinite(v)) return "—";
  const rounded = Math.round(v * 100) / 100;
  return (rounded >= 0 ? "" : "−") + yenDecFmt.format(Math.abs(rounded)) + " 円";
}

function fmtMargin(v) {
  if (v === null || !Number.isFinite(v)) return "—";
  return (v >= 0 ? "+" : "−") + pctFmt.format(Math.abs(v)) + "%";
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => t.classList.remove("show"), 1800);
}

function render() {
  const list = window.Store.loadHistory();
  const root = document.getElementById("historyList");
  const empty = document.getElementById("empty");

  if (list.length === 0) {
    root.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");

  root.innerHTML = list.map((h) => {
    const cost = Number.isFinite(h.input?.cost) ? yenIntFmt.format(h.input.cost) + " 円" : "—";
    const dt = dtFmt.format(new Date(h.savedAt));
    const cards = (h.results || []).map((r) => {
      const isBest = h.best === r.key && Number.isFinite(r.profit) && r.profit > 0;
      const cls = [
        "history-result",
        `badge-${r.key}`,
        Number.isFinite(r.profit) ? (r.profit >= 0 ? "is-profit" : "is-loss") : "is-empty",
        isBest ? "is-best" : "",
      ].filter(Boolean).join(" ");
      return `
        <div class="${cls}">
          <span class="badge badge-${r.key}">${escapeHtml(r.label)}</span>
          <span class="history-profit">${fmtProfit(r.profit)}</span>
          <span class="history-margin">${fmtMargin(r.margin)}</span>
        </div>
      `;
    }).join("");

    return `
      <li class="history-item" data-id="${escapeHtml(h.id)}">
        <header class="history-head">
          <div>
            <div class="history-date">${escapeHtml(dt)}</div>
            <div class="history-cost">仕入 ${escapeHtml(cost)}</div>
          </div>
          <button class="btn-icon" data-action="delete" aria-label="削除">🗑️</button>
        </header>
        <div class="history-results">${cards}</div>
      </li>
    `;
  }).join("");
}

function onClick(e) {
  const btn = e.target.closest('[data-action="delete"]');
  if (!btn) return;
  const item = btn.closest(".history-item");
  if (!item) return;
  if (!confirm("この履歴を削除しますか？")) return;
  window.Store.removeHistory(item.dataset.id);
  render();
  showToast("削除しました");
}

function clearAll() {
  const list = window.Store.loadHistory();
  if (list.length === 0) return;
  if (!confirm(`履歴を全て削除します（${list.length}件）。よろしいですか？`)) return;
  window.Store.clearHistory();
  render();
  showToast("全て削除しました");
}

function init() {
  document.getElementById("historyList").addEventListener("click", onClick);
  document.getElementById("clearAllBtn").addEventListener("click", clearAll);
  render();
}

document.addEventListener("DOMContentLoaded", init);
