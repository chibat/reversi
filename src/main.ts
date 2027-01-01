import "./style.css";

type Player = "black" | "white";
type Cell = Player | null;
type Board = Cell[][];
type GameState = {
  board: Board;
  turn: Player;
  lastMove: [number, number] | null;
  finished: boolean;
  passed: Player | null;
};

const STORAGE_KEY = "reversi-game-v1";
const DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],             [0, 1],
  [1, -1],  [1, 0],    [1, 1],
];
const boardElement = document.querySelector<HTMLDivElement>("#board")!;
const blackScoreElement = document.querySelector<HTMLSpanElement>("#black-score")!;
const whiteScoreElement = document.querySelector<HTMLSpanElement>("#white-score")!;
const blackCard = document.querySelector<HTMLDivElement>("#black-card")!;
const whiteCard = document.querySelector<HTMLDivElement>("#white-card")!;
const turnStone = document.querySelector<HTMLSpanElement>("#turn-stone")!;
const turnLabel = document.querySelector<HTMLSpanElement>("#turn-label")!;
const turnHint = document.querySelector<HTMLSpanElement>("#turn-hint")!;
const turnCount = document.querySelector<HTMLSpanElement>("#turn-count")!;
const saveStatus = document.querySelector<HTMLSpanElement>("#save-status")!;

function initialState(): GameState {
  const board: Board = Array.from({ length: 8 }, () => Array<Cell>(8).fill(null));
  board[3][3] = "white";
  board[3][4] = "black";
  board[4][3] = "black";
  board[4][4] = "white";
  return { board, turn: "black", lastMove: null, finished: false, passed: null };
}

function opponent(player: Player): Player {
  return player === "black" ? "white" : "black";
}

function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

function capturesFor(board: Board, row: number, col: number, player: Player): [number, number][] {
  if (!inBounds(row, col) || board[row][col] !== null) return [];
  const captured: [number, number][] = [];
  for (const [dr, dc] of DIRECTIONS) {
    const line: [number, number][] = [];
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c) && board[r][c] === opponent(player)) {
      line.push([r, c]);
      r += dr;
      c += dc;
    }
    if (line.length && inBounds(r, c) && board[r][c] === player) captured.push(...line);
  }
  return captured;
}

function legalMoves(board: Board, player: Player): [number, number][] {
  const moves: [number, number][] = [];
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      if (capturesFor(board, row, col, player).length) moves.push([row, col]);
    }
  }
  return moves;
}

function validSavedState(value: unknown): value is GameState {
  if (!value || typeof value !== "object") return false;
  const state = value as Partial<GameState>;
  return Array.isArray(state.board)
    && state.board.length === 8
    && state.board.every((row) => Array.isArray(row)
      && row.length === 8
      && row.every((cell) => cell === null || cell === "black" || cell === "white"))
    && (state.turn === "black" || state.turn === "white")
    && (state.lastMove === null || (Array.isArray(state.lastMove)
      && state.lastMove.length === 2
      && state.lastMove.every((coordinate) => Number.isInteger(coordinate) && coordinate >= 0 && coordinate < 8)))
    && typeof state.finished === "boolean"
    && (state.passed === null || state.passed === "black" || state.passed === "white");
}

function loadState(): GameState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return initialState();
    const parsed: unknown = JSON.parse(saved);
    if (validSavedState(parsed)) return parsed;
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn("Could not restore the saved game.", error);
  }
  return initialState();
}

let state = loadState();

function persist(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    saveStatus.textContent = "この端末に保存済み";
  } catch (error) {
    saveStatus.textContent = "保存できませんでした";
    console.error("Could not save the game.", error);
  }
}

function render(flippedCells: ReadonlySet<string> = new Set()): void {
  const moves = new Set(legalMoves(state.board, state.turn).map(([row, col]) => `${row},${col}`));
  let blackCount = 0;
  let whiteCount = 0;
  boardElement.replaceChildren();

  for (let row = 0; row < 8; row += 1) {
    const rowElement = document.createElement("div");
    rowElement.className = "board-line";
    rowElement.setAttribute("role", "row");
    for (let col = 0; col < 8; col += 1) {
      const cell = state.board[row][col];
      if (cell === "black") blackCount += 1;
      if (cell === "white") whiteCount += 1;
      const isLegal = moves.has(`${row},${col}`);
      const button = document.createElement("button");
      button.className = `cell${cell ? ` cell-${cell}` : ""}${isLegal ? " cell-legal" : ""}`;
      button.type = "button";
      button.setAttribute("role", "gridcell");
      button.setAttribute("aria-label", `${String.fromCharCode(65 + col)}${row + 1}${cell ? ` ${cell === "black" ? "黒" : "白"}石` : isLegal ? "置けます" : "空きマス"}`);
      button.disabled = !isLegal || state.finished;
      if (cell) {
        const stone = document.createElement("span");
        const isLastMove = state.lastMove?.[0] === row && state.lastMove[1] === col;
        const wasFlipped = flippedCells.has(`${row},${col}`);
        stone.className = `board-stone stone-${cell}${isLastMove ? " stone-last" : ""}${wasFlipped ? " stone-flipped" : ""}`;
        button.append(stone);
      } else if (isLegal) {
        const marker = document.createElement("span");
        marker.className = "legal-marker";
        button.append(marker);
      }
      button.addEventListener("click", () => play(row, col));
      rowElement.append(button);
    }
    boardElement.append(rowElement);
  }

  blackScoreElement.textContent = String(blackCount);
  whiteScoreElement.textContent = String(whiteCount);
  blackCard.classList.toggle("player-active", !state.finished && state.turn === "black");
  whiteCard.classList.toggle("player-active", !state.finished && state.turn === "white");
  turnStone.className = `turn-indicator stone-${state.turn}`;
  turnCount.innerHTML = `${String(blackCount + whiteCount - 3).padStart(2, "0")} <small>手目</small>`;

  if (state.finished) {
    turnLabel.textContent = blackCount === whiteCount ? "引き分け" : `${blackCount > whiteCount ? "BLACK" : "WHITE"} の勝ち`;
    turnHint.textContent = `対局終了 · 黒 ${blackCount} — ${whiteCount} 白`;
    turnStone.classList.add("stone-finished");
  } else {
    turnLabel.textContent = `${state.turn === "black" ? "BLACK" : "WHITE"} の番`;
    turnHint.textContent = state.passed
      ? `${state.passed === "black" ? "BLACK" : "WHITE"} はパス。続けてあなたの番です`
      : moves.size ? "光るマスに石を置いてください" : "置ける場所はありません";
    turnStone.classList.remove("stone-finished");
  }
}

function play(row: number, col: number): void {
  if (state.finished) return;
  const captured = capturesFor(state.board, row, col, state.turn);
  if (!captured.length) return;
  const flippedCells = new Set(captured.map(([capturedRow, capturedCol]) => `${capturedRow},${capturedCol}`));

  state.board[row][col] = state.turn;
  for (const [capturedRow, capturedCol] of captured) state.board[capturedRow][capturedCol] = state.turn;
  state.lastMove = [row, col];
  state.passed = null;

  const next = opponent(state.turn);
  if (legalMoves(state.board, next).length) {
    state.turn = next;
  } else {
    if (legalMoves(state.board, state.turn).length) state.passed = next;
    else state.finished = true;
  }
  persist();
  render(flippedCells);
}

document.querySelector<HTMLButtonElement>("#new-game-button")!.addEventListener("click", () => {
  const hasMoves = state.lastMove !== null || state.finished;
  if (hasMoves && !window.confirm("現在の対局を終了して、新しい対局を始めますか？")) return;
  state = initialState();
  persist();
  render();
});

document.querySelector<HTMLDivElement>("#row-labels")!.innerHTML =
  Array.from({ length: 8 }, (_, index) => `<span>${index + 1}</span>`).join("");

render();
persist();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((error: unknown) => {
      console.error("Could not register the service worker.", error);
    });
  });
}

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
let installPrompt: InstallPromptEvent | undefined;
const installButton = document.querySelector<HTMLButtonElement>("#install-button")!;
window.addEventListener("beforeinstallprompt", (event: Event) => {
  event.preventDefault();
  installPrompt = event as InstallPromptEvent;
  installButton.hidden = false;
});
installButton.addEventListener("click", async () => {
  if (!installPrompt) return;
  await installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = undefined;
  installButton.hidden = true;
});
