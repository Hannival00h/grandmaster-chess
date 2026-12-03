async function ensureOffscreen() {
  const has = await chrome.offscreen.hasDocument();
  if (!has) {
    await chrome.offscreen.createDocument({
      url: "offscreen.html",
      reasons: ["WORKERS"],
      justification: "Stockfish motorunu çalıştırmak için"
    });
  }
}
ensureOffscreen();
chrome.runtime.onStartup.addListener(ensureOffscreen);
chrome.runtime.onInstalled.addListener(ensureOffscreen);
chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === "ensure") ensureOffscreen();
});
