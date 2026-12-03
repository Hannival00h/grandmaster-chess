(() => {
  const isOnlinePage = () =>
    location.pathname.startsWith("/play/online") ||
    location.pathname.startsWith("/game/") ||
    location.pathname.startsWith("/live");

  let lastKey = "";
  let lastUrl = location.href;
  let timer = null;

  const panel = document.createElement("div");
  panel.style.cssText =
    "position:fixed;right:16px;bottom:16px;z-index:2147483647;background:#262522;color:#fff;" +
    "padding:10px 14px;border-radius:8px;font:14px sans-serif;box-shadow:0 2px 8px #0008;display:none";
  document.documentElement.appendChild(panel);

  function getBoard() {
    return document.querySelector("wc-chess-board, chess-board");
  }

  function readPosition(board) {
    const grid = Array.from({ length: 8 }, () => Array(8).fill(""));
    board.querySelectorAll(".piece").forEach((p) => {
      const t = p.className.match(/\b([wb])([pnbrqk])\b/);
      const s = p.className.match(/square-(\d)(\d)/);
      if (!t || !s) return;
      const letter = t[1] === "w" ? t[2].toUpperCase() : t[2];
      grid[8 - parseInt(s[2])][parseInt(s[1]) - 1] = letter;
    });

    const rows = grid.map((r) => {
      let out = "", empty = 0;
      r.forEach((c) => {
        if (!c) empty++;
        else {
          if (empty) out += empty;
          empty = 0;
          out += c;
        }
      });
      return out + (empty || "");
    });

    let castle = "";
    if (grid[7][4] === "K" && grid[7][7] === "R") castle += "K";
    if (grid[7][4] === "K" && grid[7][0] === "R") castle += "Q";
    if (grid[0][4] === "k" && grid[0][7] === "r") castle += "k";
    if (grid[0][4] === "k" && grid[0][0] === "r") castle += "q";

    const myColor = board.classList.contains("flipped") ? "b" : "w";
    return {
      boardState: rows.join("/"),
      fen: `${rows.join("/")} ${myColor} ${castle || "-"} - 0 1`
    };
  }

  function sq(name) {
    return `square-${name.charCodeAt(0) - 96}${name[1]}`;
  }

  function clearHints(board) {
    board.querySelectorAll(".cm-hint").forEach((e) => e.remove());
  }

  function drawHint(board, move) {
    clearHints(board);
    [move.slice(0, 2), move.slice(2, 4)].forEach((name, i) => {
      const d = document.createElement("div");
      d.className = `highlight ${sq(name)} cm-hint`;
      d.style.cssText = `background-color:${i ? "rgba(0,200,0,.75)" : "rgba(0,200,0,.4)"} !important;pointer-events:none`;
      board.appendChild(d);
    });
  }

  function update() {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      lastKey = "";
    }

    if (!isOnlinePage()) {
      panel.style.display = "none";
      return;
    }

    const board = getBoard();
    if (!board) return;

    const { boardState, fen } = readPosition(board);
    if (boardState === lastKey) return;
    lastKey = boardState;

    chrome.runtime.sendMessage({ type: "ensure" });
    chrome.runtime.sendMessage({ type: "analyze", fen }, (res) => {
      if (chrome.runtime.lastError || !res || !res.move) return;

      drawHint(board, res.move);
      const fromSq = res.move.slice(0, 2);
      const toSq = res.move.slice(2, 4);
      const scoreText = res.score !== undefined && res.score !== null ? res.score : "?";
      panel.textContent = "Önerilen: " + fromSq + " -> " + toSq + " (değerlendirme: " + scoreText + ")";
      panel.style.display = "block";
    });
  }

  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(update, 350);
  };

  new MutationObserver(schedule).observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["class"]
  });

  setInterval(update, 1500);
  schedule();
})();