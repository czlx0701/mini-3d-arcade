const status = document.querySelector("#offline-status");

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

  workers.addEventListener("controllerchange", checkOffline);
  window.addEventListener("pageshow", event => {
    if (event.persisted) checkOffline();
  });
  checkOffline();

  workers.register("./sw.js", { updateViaCache: "none" }).then(registration => {
    function watchInstall() {
      const worker = registration.installing;
      worker?.addEventListener("statechange", () => {
        if (worker.state === "redundant" && !workers.controller) {
          showStatus("离线准备未完成，请联网刷新");
        }
      });
    }
    watchInstall();
    registration.addEventListener("updatefound", watchInstall);
  }).catch(() => {
    if (!workers.controller) showStatus("离线准备未完成，请联网刷新");
  });
}
