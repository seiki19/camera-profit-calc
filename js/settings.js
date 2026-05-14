"use strict";

function parseNum(v) {
  if (v === null || v === undefined) return NaN;
  const cleaned = String(v).replace(/[,\s%]/g, "");
  if (cleaned === "") return NaN;
  return Number(cleaned);
}

function fillForm(settings) {
  const form = document.getElementById("settingsForm");
  for (const el of form.querySelectorAll("input[name]")) {
    const name = el.name;
    const raw = settings[name];
    if (!Number.isFinite(raw)) { el.value = ""; continue; }
    el.value = el.dataset.percent !== undefined ? (raw * 100) : raw;
  }
}

function collectForm() {
  const form = document.getElementById("settingsForm");
  const out = {};
  for (const el of form.querySelectorAll("input[name]")) {
    const v = parseNum(el.value);
    if (!Number.isFinite(v)) continue;
    out[el.name] = el.dataset.percent !== undefined ? (v / 100) : v;
  }
  return out;
}

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => t.classList.remove("show"), 1800);
}

function init() {
  fillForm(window.Store.loadSettings());

  document.getElementById("settingsForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const merged = window.Store.saveSettings(collectForm());
    fillForm(merged);
    showToast("設定を保存しました");
  });

  document.getElementById("resetBtn").addEventListener("click", () => {
    if (!confirm("既定値に戻しますか？")) return;
    fillForm(window.Store.resetSettings());
    showToast("既定値に戻しました");
  });
}

document.addEventListener("DOMContentLoaded", init);
