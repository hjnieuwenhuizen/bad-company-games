if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch((error: unknown) => {
    console.warn("Offline play is unavailable.", error);
  });
}

const installHelp = document.querySelector<HTMLElement>("#install-help")!;
const installButton = installHelp.querySelector("button")!;

interface InstallPrompt extends Event {
  prompt(): Promise<unknown>;
}

// Keep browser menu instructions available if the native prompt is dismissed.
window.addEventListener("beforeinstallprompt", (event) => {
  const prompt = event as InstallPrompt;
  installButton.hidden = false;
  installButton.onclick = () => {
    installButton.hidden = true;
    installButton.onclick = null;
    void prompt.prompt().catch(() => {});
  };
});
window.addEventListener("appinstalled", () => {
  installHelp.hidden = true;
});
