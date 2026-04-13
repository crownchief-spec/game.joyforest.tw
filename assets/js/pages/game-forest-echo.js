import { badges } from "../data/badges.js";
import { getBadges, getProgress, resetGameProgress, setBadges, setProgress } from "../core/storage.js";
import { openModal, showToast } from "../core/ui.js";

const gameId = "forest-echo";
const tasks = [
  { id: "echo-1", title: "樹梢風聲", prompt: "聆聽風吹過樹梢，勾選你聽到的聲音元素。" },
  { id: "echo-2", title: "步道腳步", prompt: "觀察步道上不同材質發出的腳步聲。" },
  { id: "echo-3", title: "水岸回音", prompt: "靠近水邊，感受水聲與周圍聲音層次。" },
  { id: "echo-4", title: "鳥鳴定位", prompt: "辨識至少一種鳥鳴方位，拍下你的觀察點。" },
  { id: "echo-5", title: "森林靜默", prompt: "記錄一段安靜時刻，拍攝最具代表性的場景。" }
];

const defaultState = {
  gameId,
  tasks: {},
  finishedAt: null
};

const els = {
  doneCount: document.getElementById("echoDoneCount"),
  current: document.getElementById("echoCurrent"),
  badgeState: document.getElementById("echoBadgeState"),
  taskList: document.getElementById("echoTaskList"),
  photoInput: document.getElementById("echoPhotoInput"),
  completeBtn: document.getElementById("echoCompleteBtn"),
  resetBtn: document.getElementById("echoResetBtn"),
  message: document.getElementById("echoMessage")
};

let state = getProgress(gameId, defaultState);

function getDoneCount() {
  return tasks.filter((task) => state.tasks[task.id]?.status === "done").length;
}

function getCurrentTask() {
  return tasks.find((task) => state.tasks[task.id]?.status !== "done") || null;
}

function renderTaskList() {
  els.taskList.innerHTML = tasks
    .map((task) => {
      const done = state.tasks[task.id]?.status === "done";
      return `
        <article class="task-item">
          <div class="task-head">
            <div>
              <h3>${task.title}</h3>
              <p>${task.prompt}</p>
            </div>
            <span class="status-pill ${done ? "status-complete" : "status-pending"}">${done ? "已完成" : "未完成"}</span>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderStats() {
  const done = getDoneCount();
  const currentTask = getCurrentTask();
  els.doneCount.textContent = `${done} / ${tasks.length}`;
  els.current.textContent = currentTask ? currentTask.title : "全部完成";
  els.badgeState.textContent = done === tasks.length ? "已解鎖" : "未解鎖";
}

function save() {
  setProgress(gameId, state);
}

function unlockBadgeIfNeeded() {
  if (getDoneCount() !== tasks.length || state.finishedAt) return;
  state.finishedAt = new Date().toISOString();
  save();

  const badgeState = getBadges({});
  const badgeDef = badges.find((item) => item.id === "sound-observer");
  badgeState["sound-observer"] = {
    ...badgeDef,
    unlocked: true,
    taskName: "森林回聲：聲景拍照探索",
    unlockedAt: state.finishedAt,
    status: "completed"
  };
  setBadges(badgeState);
  openModal({
    title: "獲得新徽章",
    body: "你已完成森林回聲任務，獲得「聲景觀察員」徽章。"
  });
}

async function toDataURL(file) {
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function completeCurrentTask() {
  const current = getCurrentTask();
  if (!current) {
    showToast("所有聲景任務已完成");
    return;
  }
  const file = els.photoInput.files?.[0];
  if (!file) {
    els.message.textContent = "請先上傳現地照片。";
    return;
  }

  const dataUrl = await toDataURL(file);
  state.tasks[current.id] = {
    status: "done",
    completedAt: new Date().toISOString(),
    photo: { name: file.name, dataUrl }
  };
  save();
  unlockBadgeIfNeeded();
  els.photoInput.value = "";
  els.message.textContent = `已完成「${current.title}」`;
  showToast("任務完成，已記錄照片");
  render();
}

function render() {
  renderTaskList();
  renderStats();
}

function bindEvents() {
  els.completeBtn.addEventListener("click", completeCurrentTask);
  els.resetBtn.addEventListener("click", () => {
    if (!window.confirm("確定要重新開始森林回聲任務？")) return;
    resetGameProgress(gameId);
    const badgeState = getBadges({});
    delete badgeState["sound-observer"];
    setBadges(badgeState);
    state = structuredClone(defaultState);
    render();
    showToast("已重新開始");
  });
}

render();
bindEvents();
