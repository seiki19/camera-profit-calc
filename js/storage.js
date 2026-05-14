"use strict";

const SETTINGS_KEY = "profit-calc:settings:v1";
const HISTORY_KEY = "profit-calc:history:v1";
const HISTORY_MAX = 200;

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const saved = raw ? JSON.parse(raw) : {};
    return { ...window.Profit.DEFAULT_SETTINGS, ...saved };
  } catch {
    return { ...window.Profit.DEFAULT_SETTINGS };
  }
}

function saveSettings(obj) {
  const merged = { ...window.Profit.DEFAULT_SETTINGS, ...obj };
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged));
  return merged;
}

function resetSettings() {
  localStorage.removeItem(SETTINGS_KEY);
  return { ...window.Profit.DEFAULT_SETTINGS };
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function pushHistory(entry) {
  const list = loadHistory();
  const id = (typeof crypto !== "undefined" && crypto.randomUUID)
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const item = { id, savedAt: Date.now(), ...entry };
  list.unshift(item);
  if (list.length > HISTORY_MAX) list.length = HISTORY_MAX;
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
  return item;
}

function removeHistory(id) {
  const list = loadHistory().filter((h) => h.id !== id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
}

function clearHistory() {
  localStorage.removeItem(HISTORY_KEY);
}

window.Store = { loadSettings, saveSettings, resetSettings, loadHistory, pushHistory, removeHistory, clearHistory };
