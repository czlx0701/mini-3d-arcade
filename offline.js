const status = document.querySelector("#offline-status");
const updateButton = document.querySelector("#arcade-update");
const updateStatus = document.querySelector("#update-status");

function showStatus(text, ready = false) {
  status.textContent = text;
  status.dataset.ready = String(ready);
}

if (!("serviceWorker" in navigator) || !("caches" in window)) {
  showStatus("当前浏览器无法准备离线游戏");
} else {
  const workers = navigator.serviceWorker;
  let timer;
  let activeChannel;

  function checkOffline() {
    if (!workers.controller) return;
    activeChannel?.port1.close();
    clearTimeout(timer);

    const channel = new MessageChannel();
    activeChannel = channel;
    timer = setTimeout(() => {
      channel.port1.close();
      showStatus("离线准备未完成，请联网刷新");
    }, 45000);
    channel.port1.onmessage = ({ data: ready }) => {
      clearTimeout(timer);
      channel.port1.close();
      showStatus(ready ? "可离线游玩" : "离线准备未完成，请联网刷新", ready);
    };
    workers.controller.postMessage("offline-status", [channel.port2]);
  }

  let reloadAfterUpdate = false;
  workers.addEventListener("controllerchange", () => {
    if (reloadAfterUpdate) {
      location.reload();
      return;
    }
    checkOffline();
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted) checkOffline();
  });
  checkOffline();

  workers.register("./sw.js", { updateViaCache: "none" }).then(registration => {
    let checking = false;
    let applying = false;
    let lastCheck = 0;

    function renderUpdate(message = "") {
      const waiting = registration.waiting && workers.controller;
      const installing = registration.installing && workers.controller;
      updateButton.textContent = waiting ? "应用更新" : "检查更新";
      updateButton.disabled = Boolean(checking || installing || applying);
      updateStatus.textContent = applying ? "正在应用新版…"
        : waiting ? "新版已就绪"
        : installing ? "正在下载新版…"
        : checking ? "正在检查…"
        : message;
    }

    async function checkForUpdate(manual = false) {
      if (checking || applying || registration.waiting || registration.installing) return;
      if (!manual && Date.now() - lastCheck < 60000) return;
      checking = true;
      lastCheck = Date.now();
      renderUpdate();
      let message = "";
      try {
        await registration.update();
        if (manual) message = "当前已是最新版";
      } catch {
        if (manual) message = "检查失败，请联网后重试";
      } finally {
        checking = false;
        renderUpdate(message);
      }
    }

    function watchInstall() {
      const worker = registration.installing;
      if (!worker) return;
      renderUpdate();
      worker.addEventListener("statechange", () => {
        if (worker.state === "redundant") {
          if (!workers.controller) showStatus("离线准备未完成，请联网刷新");
          renderUpdate("下载新版失败，请重试");
          return;
        }
        renderUpdate();
      });
    }

    updateButton.hidden = false;
    updateButton.addEventListener("click", () => {
      const worker = registration.waiting;
      if (!worker) {
        checkForUpdate(true);
        return;
      }
      applying = true;
      reloadAfterUpdate = true;
      renderUpdate();
      const timeout = setTimeout(() => {
        applying = false;
        reloadAfterUpdate = false;
        renderUpdate("更新未完成，请重试");
      }, 15000);
      workers.addEventListener("controllerchange", () => clearTimeout(timeout), { once: true });
      worker.postMessage("apply-update");
    });
    registration.addEventListener("updatefound", watchInstall);
    workers.addEventListener("controllerchange", () => renderUpdate());
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) checkForUpdate();
    });
    window.addEventListener("online", () => checkForUpdate());
    renderUpdate();
    watchInstall();
    if (workers.controller) checkForUpdate();
  }).catch(() => {
    if (!workers.controller) showStatus("离线准备未完成，请联网刷新");
  });
}
