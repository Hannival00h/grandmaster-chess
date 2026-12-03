// Stockfish dosyası bu klasörde olmalı (README'ye bak)
const engine = new Worker("stockfish-19-lite-single.js");
let pending = null; // {resolve, lastInfo}
let ready = false;

engine.onmessage = (e) => {
  const line = typeof e.data === "string" ? e.data : "";
  if (line === "uciok") engine.postMessage("isready");
  if (line === "readyok") ready = true;
  if (!pending) return;
  if (line.startsWith("info") && line.includes(" score ")) {
    const cp = line.match(/score cp (-?\d+)/);
    const mate = line.match(/score mate (-?\d+)/);
    if (cp) pending.score = (parseInt(cp[1]) / 100).toFixed(2);
    if (mate) pending.score = "#" + mate[1];
  }
  if (line.startsWith("bestmove")) {
    const move = line.split(" ")[1];
    const p = pending;
    pending = null;
    p.resolve({ move, score: p.score });
  }
};
engine.postMessage("uci");

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.type !== "analyze") return;
  if (pending) {
    engine.postMessage("stop");
    pending.resolve(null);
    pending = null;
  }
  const start = () => {
    new Promise((resolve) => {
      pending = { resolve, score: null };
      engine.postMessage("position fen " + msg.fen);
      engine.postMessage("go movetime 1000");
    }).then(sendResponse);
  };
  if (ready) start();
  else {
    const t = setInterval(() => { if (ready) { clearInterval(t); start(); } }, 100);
  }
  return true; // async cevap
});
