function getRndInteger(min, max) {
  return Math.floor(Math.random() * (max - min) ) + min;
}

function neighbors(index) {
  const result = [];

  for (let i = -1; i < 2; i++) {
    for (let j = -1; j < 2; j++) {
      if (i == 0 && j == 0) {
        continue;
      }
      if (index % COLUMNS == 0 && i == -1) {
        continue;
      } else if (index % COLUMNS == COLUMNS - 1 && i == 1) {
        continue;
      }

      const n = index + j * COLUMNS + i;
      if (0 <= n && n < TILES) {
        result.push(n);
      }
    }
  }
  return result;
}

let ROWS = 16;
let COLUMNS = 30;
let TILES = ROWS*COLUMNS;
let BOMBS = 99;

// --- stan gry ---
const board = new Array(TILES).fill(0);
const bombs = [];
const tiles = [];
const revealed = new Array(TILES).fill(false);
const flagged = new Array(TILES).fill(false);
let revealedCount = 0;
let flagCount = 0;
let gameOver = false;

// --- timer ---
let timerId = null;
let startTime = 0;

// --- elementy strony ---
const boardEl = document.getElementById("board");
const bombCounterEl = document.getElementById("bomb-counter");
const timerEl = document.getElementById("timer");
const restartBtn = document.getElementById("restart");

boardEl.style.gridTemplateColumns = `repeat(${COLUMNS}, var(--tile-size))`;

// pola tworzymy raz, a przy restarcie tylko czyścimy
for (let i = 0; i < TILES; i++) {
  const tile = document.createElement("div");
  tile.classList.add("tile");

  tile.addEventListener("click", function () {
    reveal(i);
  });

  tile.addEventListener("contextmenu", function (event) {
    event.preventDefault();
    toggleFlag(i);
  });

  boardEl.appendChild(tile);
  tiles.push(tile);
}

restartBtn.addEventListener("click", newGame);

// --- wyświetlacze ---
function pad2(n) {
  return String(n).padStart(2, "0");
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return pad2(minutes) + ":" + pad2(seconds);
}

function updateTimerDisplay() {
  const elapsed = Math.floor((Date.now() - startTime) / 1000);
  timerEl.textContent = formatTime(elapsed);
}

function startTimer() {
  if (timerId !== null) return;
  startTime = Date.now();
  timerId = setInterval(updateTimerDisplay, 250);
}

function stopTimer() {
  if (timerId === null) return;
  updateTimerDisplay();
  clearInterval(timerId);
  timerId = null;
}

// bomby minus flagi (może zejść poniżej zera)
function updateBombCounter() {
  const left = BOMBS - flagCount;
  bombCounterEl.textContent = (left < 0 ? "-" : "") + pad2(Math.abs(left));
}

function setFace(state) {
  restartBtn.dataset.state = state; // "playing", "lost" albo "won"
}

// --- nowa gra ---
function placeBombs() {
  board.fill(0);
  bombs.length = 0;

  while (bombs.length < BOMBS) {
    const position = getRndInteger(0, TILES);
    if (!bombs.includes(position)) {
      bombs.push(position);
    }
  }

  for (const bomb of bombs) {
    board[bomb] = 9;
  }

  for (const bomb of bombs) {
    for (const n of neighbors(bomb)) {
      if (board[n] != 9) {
        board[n] += 1;
      }
    }
  }
}

function newGame() {
  stopTimer();
  timerEl.textContent = formatTime(0);

  placeBombs();
  revealed.fill(false);
  flagged.fill(false);
  revealedCount = 0;
  flagCount = 0;
  gameOver = false;

  for (const tile of tiles) {
    tile.className = "tile";
    tile.textContent = "";
  }

  updateBombCounter();
  setFace("playing");
}

// --- logika ---
function showTile(i) {
  revealed[i] = true;
  revealedCount++;

  const tile = tiles[i];
  tile.classList.add("revealed");

  if (board[i] > 0 && board[i] < 9) {
    tile.textContent = board[i];
    tile.classList.add("n" + board[i]);
  }
}

function revealTile(i) {
  if (revealed[i] || flagged[i]) return false;

  if (board[i] === 9) {
    tiles[i].classList.add("bomb");
    return true;
  }

  const stack = [i];
  while (stack.length > 0) {
    const current = stack.pop();
    if (revealed[current] || flagged[current]) continue;

    showTile(current);

    if (board[current] === 0) {
      for (const n of neighbors(current)) {
        if (!revealed[n]) {
          stack.push(n);
        }
      }
    }
  }
  return false;
}

function lose() {
  gameOver = true;
  stopTimer();
  revealAllBombs();
  setFace("lost");
}

function reveal(i) {
  if (gameOver || flagged[i]) return;

  startTimer();

  if (revealed[i]) {
    chord(i);
    return;
  }

  if (revealTile(i)) {
    lose();
    return;
  }
  checkWin();
}

function chord(i) {
  if (board[i] === 0 || board[i] === 9) return;

  const around = neighbors(i);

  let flagsAround = 0;
  for (const n of around) {
    if (flagged[n]) flagsAround++;
  }

  if (flagsAround !== board[i]) return;

  let hitBomb = false;
  for (const n of around) {
    if (!flagged[n] && !revealed[n]) {
      if (revealTile(n)) {
        hitBomb = true;
      }
    }
  }

  if (hitBomb) {
    lose();
  } else {
    checkWin();
  }
}

function toggleFlag(i) {
  if (gameOver || revealed[i]) return;

  startTimer();

  flagged[i] = !flagged[i];
  flagCount += flagged[i] ? 1 : -1;
  tiles[i].classList.toggle("flag", flagged[i]);
  updateBombCounter();
}

function revealAllBombs() {
  for (const b of bombs) {
    tiles[b].classList.add("revealed", "mine");
  }
}

function checkWin() {
  if (revealedCount === TILES - BOMBS) {
    gameOver = true;
    stopTimer();
    setFace("won");
  }
}


for (const name of ["zarowka.png", "pzarowka.png", "szarowka.png"]) {
  new Image().src = "images/" + name;
}

newGame();