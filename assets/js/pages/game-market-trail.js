import { badges } from "../data/badges.js";
import { getBadges, getProgress, resetGameProgress, setBadges, setProgress } from "../core/storage.js";
import { openModal, showToast } from "../core/ui.js";

const gameId = "market-trail";
const stations = [
  { id: "station-1", name: "旅客服務站", code: "FOREST-01", story: "在地木材再利用故事牆" },
  { id: "station-2", name: "合作咖啡點", code: "FOREST-02", story: "友善農產與循環杯行動" },
  { id: "station-3", name: "文創小店", code: "FOREST-03", story: "地方職人工藝與素材來源" },
  { id: "station-4", name: "社區展點", code: "FOREST-04", story: "社區導覽與生態維護紀錄" }
];

const defaultState = {
  gameId,
  stations: {},
  finishedAt: null
};

const els = {
  doneCount: document.getElementById("trailDoneCount"),
  current: document.getElementById("trailCurrent"),
  badgeState: document.getElementById("trailBadgeState"),
  taskList: document.getElementById("trailTaskList"),
  codeInput: document.getElementById("trailCodeInput"),
  verifyBtn: document.getElementById("trailVerifyBtn"),
  resetBtn: document.getElementById("trailResetBtn"),
  message: document.getElementById("trailMessage")
};

let state = getProgress(gameId, defaultState);

function doneCount() {
  return stations.filter((station) => state.stations[station.id]?.status === "done").length;
}

function currentStation() {
  return stations.find((station) => state.stations[station.id]?.status !== "done") || null;
}

function renderStations() {
  els.taskList.innerHTML = stations
    .map((station) => {
      const done = state.stations[station.id]?.status === "done";
      return `
        <article class="task-item">
          <div class="task-head">
            <div>
              <h3>${station.name}</h3>
              <p>${station.story}</p>
            </div>
            <span class="status-pill ${done ? "status-complete" : "status-pending"}">${done ? "已集章" : "待解鎖"}</span>
          </div>
          <p class="muted">測試碼：${station.code}</p>
        </article>
      `;
    })
    .join("");
}

function renderStats() {
  const done = doneCount();
  const current = currentStation();
  els.doneCount.textContent = `${done} / ${stations.length}`;
  els.current.textContent = current ? current.name : "全部完成";
  els.badgeState.textContent = done === stations.length ? "已解鎖" : "未解鎖";
}

function save() {
  setProgress(gameId, state);
}

function unlockBadgeIfNeeded() {
  if (doneCount() !== stations.length || state.finishedAt) return;
  state.finishedAt = new Date().toISOString();
  save();

  const badgeState = getBadges({});
  const badgeDef = badges.find((item) => item.id === "city-treasure-hunter");
  badgeState["city-treasure-hunter"] = {
    ...badgeDef,
    unlocked: true,
    taskName: "在地合作尋寶：QR 任務集章",
    unlockedAt: state.finishedAt,
    status: "completed"
  };
  setBadges(badgeState);
  openModal({
    title: "獲得新徽章",
    body: "你已完成四站尋寶，獲得「城市尋寶家」徽章。"
  });
}

function verifyCode() {
  const station = currentStation();
  if (!station) {
    showToast("已完成所有站點");
    return;
  }
  const input = els.codeInput.value.trim().toUpperCase();
  if (!input) {
    els.message.textContent = "請輸入現場提示碼。";
    return;
  }
  if (input !== station.code) {
    els.message.textContent = "提示碼不正確，請在現場再次確認。";
    return;
  }
  state.stations[station.id] = {
    status: "done",
    completedAt: new Date().toISOString()
  };
  save();
  unlockBadgeIfNeeded();
  els.message.textContent = `${station.name} 已完成集章`;
  els.codeInput.value = "";
  showToast("集章成功");
  render();
}

function render() {
  renderStations();
  renderStats();
}

function bindEvents() {
  els.verifyBtn.addEventListener("click", verifyCode);
  els.resetBtn.addEventListener("click", () => {
    if (!window.confirm("確定要重新開始尋寶任務？")) return;
    resetGameProgress(gameId);
    const badgeState = getBadges({});
    delete badgeState["city-treasure-hunter"];
    setBadges(badgeState);
    state = structuredClone(defaultState);
    render();
    showToast("已重新開始");
  });
}

render();
bindEvents();
