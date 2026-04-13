import { luodongCheckpoints, radiusOptions } from "../data/luodong-checkpoints.js";
import { badges } from "../data/badges.js";
import {
  getBadges,
  getProgress,
  getSettings,
  resetGameProgress,
  setBadges,
  setProgress,
  setSettings
} from "../core/storage.js";
import { createGeoWatcher, distanceInMeters, requestCurrentPosition } from "../core/geo.js";
import { getGeoErrorMessage } from "../core/permissions.js";
import { openModal, showToast, statusClass, statusText } from "../core/ui.js";

const gameId = "luodong";

const els = {
  completedCount: document.getElementById("completedCount"),
  readyCount: document.getElementById("readyCount"),
  locState: document.getElementById("locState"),
  progressBar: document.getElementById("progressBar"),
  requestLocationBtn: document.getElementById("requestLocationBtn"),
  refreshLocationBtn: document.getElementById("refreshLocationBtn"),
  resetProgressBtn: document.getElementById("resetProgressBtn"),
  radiusSelect: document.getElementById("radiusSelect"),
  locationMessage: document.getElementById("locationMessage"),
  currentCoords: document.getElementById("currentCoords"),
  nearbySummary: document.getElementById("nearbySummary"),
  checkpointList: document.getElementById("checkpointList")
};

const defaultProgress = {
  gameId: "luodong-gps",
  completedCount: 0,
  checkpoints: {},
  lastKnownPosition: null,
  finishedAt: null
};

let progress = getProgress(gameId, defaultProgress);
const settings = getSettings({ luodongRadius: 50 });
let activeRadius = settings.luodongRadius || 50;
let watcher;
let distances = {};

function ensureProgressShape() {
  if (!progress || typeof progress !== "object") {
    progress = structuredClone(defaultProgress);
  }
}

function checkpointState(id) {
  return progress.checkpoints[id]?.status || "pending";
}

function getCompletedCount() {
  return luodongCheckpoints.filter((cp) => checkpointState(cp.id) !== "pending").length;
}

function renderRadiusOptions() {
  els.radiusSelect.innerHTML = radiusOptions
    .map((radius) => `<option value="${radius}" ${activeRadius === radius ? "selected" : ""}>${radius} 公尺</option>`)
    .join("");
}

function updateSummary(position) {
  if (!position) {
    els.currentCoords.textContent = "未取得";
    els.readyCount.textContent = "0";
    els.nearbySummary.textContent = "尚未開始定位。";
    return;
  }

  els.currentCoords.textContent = `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}（誤差 ±${Math.round(position.accuracy)}m）`;
  const readyPoints = luodongCheckpoints.filter((cp) => (distances[cp.id] ?? Infinity) <= activeRadius);
  els.readyCount.textContent = String(readyPoints.length);
  if (readyPoints.length === 0) {
    els.nearbySummary.textContent = "尚未接近任務點，請持續探索。";
  } else {
    els.nearbySummary.innerHTML = readyPoints
      .map((cp) => `<div><span class="checkpoint-dot ready"></span>${cp.name}（可打卡）</div>`)
      .join("");
  }
}

function saveProgress() {
  progress.completedCount = getCompletedCount();
  setProgress(gameId, progress);
}

function unlockBadgeIfNeeded() {
  if (progress.finishedAt) return;
  const isAllDone = getCompletedCount() === luodongCheckpoints.length;
  if (!isAllDone) return;

  progress.finishedAt = new Date().toISOString();
  saveProgress();

  const badgeState = getBadges({});
  const badgeDef = badges.find((badge) => badge.id === "luodong-explorer");
  badgeState["luodong-explorer"] = {
    ...badgeDef,
    unlocked: true,
    taskName: "羅東運動公園 GPS 打卡任務",
    unlockedAt: progress.finishedAt,
    status: "completed"
  };
  setBadges(badgeState);

  openModal({
    title: "恭喜完成核心任務",
    body: "你已完成 10 個任務點，並獲得「羅東探險家」徽章！可前往徽章頁查看。"
  });
}

function renderStats() {
  const completed = getCompletedCount();
  const total = luodongCheckpoints.length;
  els.completedCount.textContent = `${completed} / ${total}`;
  els.progressBar.style.width = `${(completed / total) * 100}%`;
}

function buildCheckpointCard(cp) {
  const state = checkpointState(cp.id);
  const distance = distances[cp.id];
  const canCheckIn = typeof distance === "number" && distance <= activeRadius && state === "pending";
  const canUploadPhoto = state === "arrived" || state === "photo_done";
  const photoPreview = progress.checkpoints[cp.id]?.photo?.dataUrl;
  const distanceText = typeof distance === "number" ? `${Math.round(distance)}m` : "--";

  return `
    <article class="task-item" data-cp-id="${cp.id}">
      <div class="task-head">
        <div>
          <h3>${cp.order}. ${cp.name}</h3>
          <p>${cp.description}</p>
          <p class="muted">距離：${distanceText} | 判定半徑：${activeRadius}m</p>
        </div>
        <span class="status-pill ${statusClass(state)}">${statusText(state)}</span>
      </div>
      <div class="task-actions">
        <button class="btn btn-secondary checkin-btn" ${canCheckIn ? "" : "disabled"}>
          ${canCheckIn ? "到點打卡" : "尚未抵達可打卡範圍"}
        </button>
        <label class="btn btn-ghost" style="${canUploadPhoto ? "" : "opacity:.5;pointer-events:none;"}">
          ${photoPreview ? "重新上傳照片" : "拍照/上傳照片"}
          <input class="photo-input" type="file" accept="image/*" capture="environment" style="display:none" ${
            canUploadPhoto ? "" : "disabled"
          } />
        </label>
      </div>
      ${photoPreview ? `<img src="${photoPreview}" alt="${cp.name} 任務照片預覽" style="border-radius:12px;max-height:180px;object-fit:cover;" />` : ""}
    </article>
  `;
}

function renderList() {
  els.checkpointList.innerHTML = luodongCheckpoints.map((cp) => buildCheckpointCard(cp)).join("");
  bindCardEvents();
}

function render() {
  renderStats();
  renderList();
  updateSummary(progress.lastKnownPosition);
}

function updateDistances(position) {
  const current = { lat: position.lat, lng: position.lng };
  distances = Object.fromEntries(
    luodongCheckpoints.map((cp) => [cp.id, distanceInMeters(current, { lat: cp.lat, lng: cp.lng })])
  );
}

function bindCardEvents() {
  els.checkpointList.querySelectorAll(".task-item").forEach((node) => {
    const cpId = node.dataset.cpId;
    const checkinBtn = node.querySelector(".checkin-btn");
    const photoInput = node.querySelector(".photo-input");

    checkinBtn?.addEventListener("click", () => {
      progress.checkpoints[cpId] = {
        ...(progress.checkpoints[cpId] || {}),
        status: "arrived",
        arrivedAt: new Date().toISOString()
      };
      saveProgress();
      unlockBadgeIfNeeded();
      showToast("打卡成功，接著可上傳照片完成進階任務。");
      render();
    });

    photoInput?.addEventListener("change", async (event) => {
      const file = event.target.files?.[0];
      if (!file) return;
      const dataUrl = await toDataURL(file);
      progress.checkpoints[cpId] = {
        ...(progress.checkpoints[cpId] || {}),
        status: "photo_done",
        photo: {
          fileName: file.name,
          dataUrl,
          takenAt: new Date().toISOString()
        }
      };
      saveProgress();
      unlockBadgeIfNeeded();
      showToast("照片任務完成");
      render();
    });
  });
}

function toDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function onLocationSuccess(position) {
  progress.lastKnownPosition = {
    lat: position.lat,
    lng: position.lng,
    accuracy: position.accuracy,
    updatedAt: new Date().toISOString()
  };
  saveProgress();
  updateDistances(position);
  els.locState.textContent = "定位中";
  els.locationMessage.textContent = "定位成功，已更新任務點距離。";
  render();
}

function onLocationError(error) {
  els.locState.textContent = "定位失敗";
  els.locationMessage.textContent = getGeoErrorMessage(error);
}

function startWatchLocation() {
  watcher?.stop();
  watcher = createGeoWatcher({
    onUpdate: onLocationSuccess,
    onError: onLocationError
  });
}

async function refreshCurrentPosition() {
  try {
    const position = await requestCurrentPosition();
    onLocationSuccess(position);
  } catch (error) {
    onLocationError(error);
  }
}

function bindEvents() {
  els.requestLocationBtn.addEventListener("click", async () => {
    els.locState.textContent = "請求中";
    try {
      await refreshCurrentPosition();
      startWatchLocation();
      showToast("定位已啟用");
    } catch (error) {
      onLocationError(error);
    }
  });

  els.refreshLocationBtn.addEventListener("click", refreshCurrentPosition);

  els.resetProgressBtn.addEventListener("click", () => {
    if (!window.confirm("確定要清除本遊戲進度嗎？")) return;
    resetGameProgress(gameId);
    const badgeState = getBadges({});
    delete badgeState["luodong-explorer"];
    setBadges(badgeState);
    progress = structuredClone(defaultProgress);
    distances = {};
    showToast("已清除遊戲進度");
    render();
  });

  els.radiusSelect.addEventListener("change", (event) => {
    activeRadius = Number(event.target.value);
    setSettings({ ...settings, luodongRadius: activeRadius });
    if (progress.lastKnownPosition) {
      updateDistances(progress.lastKnownPosition);
    }
    render();
  });
}

function init() {
  ensureProgressShape();
  renderRadiusOptions();
  if (progress.lastKnownPosition) {
    updateDistances(progress.lastKnownPosition);
  }
  render();
  bindEvents();
}

init();
