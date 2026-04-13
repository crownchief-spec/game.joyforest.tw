import { badges } from "../data/badges.js";
import { getBadges } from "../core/storage.js";

const badgeListEl = document.getElementById("badgeList");
const noBadgeStateEl = document.getElementById("noBadgeState");
const badgeState = getBadges({});

function formatDate(iso) {
  if (!iso) return "尚未完成";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "尚未完成";
  return date.toLocaleDateString("zh-TW");
}

function render() {
  badgeListEl.innerHTML = badges
    .map((badge) => {
      const unlocked = badgeState[badge.id]?.unlocked;
      const unlockedAt = badgeState[badge.id]?.unlockedAt;
      const taskName = badgeState[badge.id]?.taskName || "對應任務";
      return `
      <article class="badge-card">
        <div class="badge-mark"></div>
        <h3>${badge.name}</h3>
        <p>${badge.description}</p>
        <p class="muted" style="margin-top:8px;">任務名稱：${taskName}</p>
        <p class="muted">完成日期：${formatDate(unlockedAt)}</p>
        <p style="margin-top:8px;">
          <span class="status-pill ${unlocked ? "status-complete" : "status-pending"}">${unlocked ? "已完成" : "未解鎖"}</span>
        </p>
      </article>
    `;
    })
    .join("");

  const unlockedCount = Object.values(badgeState).filter((item) => item?.unlocked).length;
  noBadgeStateEl.classList.toggle("hidden", unlockedCount > 0);
}

render();
