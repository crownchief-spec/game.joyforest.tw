let toastTimer;

export function showToast(message) {
  const toastEl = document.getElementById("globalToast");
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove("show");
  }, 2400);
}

export function openModal({ title, body, confirmText = "我知道了" }) {
  const mount = document.getElementById("modalMount");
  if (!mount) return;
  mount.innerHTML = `
    <div class="modal-overlay" role="dialog" aria-modal="true">
      <div class="modal">
        <h3>${title}</h3>
        <p style="margin-top:8px;">${body}</p>
        <button class="btn btn-primary" id="modalConfirmBtn" style="margin-top:16px; width:100%;">
          ${confirmText}
        </button>
      </div>
    </div>
  `;
  mount.querySelector("#modalConfirmBtn")?.addEventListener("click", () => {
    mount.innerHTML = "";
  });
}

export function statusClass(status) {
  if (status === "photo_done") return "status-photo";
  if (status === "arrived") return "status-arrived";
  return "status-pending";
}

export function statusText(status) {
  if (status === "photo_done") return "已拍照完成";
  if (status === "arrived") return "已到點";
  return "未完成";
}
