const NS = "forestQuest.v1";

function safeParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch (error) {
    return fallback;
  }
}

export function getProgress(gameId, defaultState) {
  const key = `${NS}.progress.${gameId}`;
  return safeParse(localStorage.getItem(key), defaultState);
}

export function setProgress(gameId, state) {
  localStorage.setItem(`${NS}.progress.${gameId}`, JSON.stringify(state));
}

export function getSettings(defaultSettings = {}) {
  return safeParse(localStorage.getItem(`${NS}.settings`), defaultSettings);
}

export function setSettings(settings) {
  localStorage.setItem(`${NS}.settings`, JSON.stringify(settings));
}

export function getBadges(defaultValue = {}) {
  return safeParse(localStorage.getItem(`${NS}.badges`), defaultValue);
}

export function setBadges(state) {
  localStorage.setItem(`${NS}.badges`, JSON.stringify(state));
}

export function resetGameProgress(gameId) {
  localStorage.removeItem(`${NS}.progress.${gameId}`);
}

export function resetAllProgress() {
  Object.keys(localStorage)
    .filter((key) => key.startsWith(NS))
    .forEach((key) => localStorage.removeItem(key));
}
