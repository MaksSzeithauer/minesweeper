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

const LEVELS = {
  easy:   { rows: 9,  cols: 9,  bombs: 10 },
  medium: { rows: 16, cols: 16, bombs: 40 },
  hard:   { rows: 16, cols: 30, bombs: 99 }
};

let ROWS, COLUMNS, TILES, BOMBS;

const boardEl = document.getElementById("board");
const bombCounterEl = document.getElementById("bombCounter");
const timerEl = document.getElementById("timer");
const restartEl = document.getElementById("restart");
const levelButtons = document.querySelectorAll(".level");

function setLevel(name) {
  const level = LEVELS[name];
  ROWS = level.rows;
  COLUMNS = level.cols;
  BOMBS = level.bombs;
  TILES = ROWS * COLUMNS;

  boardEl.style.gridTemplateColumns = `repeat(${COLUMNS}, var(--tile-size))`;

  for (const button of levelButtons) {
    button.classList.toggle("active", button.dataset.level === name);
  }

  newGame();
}

// stan gry (ustawiany w newGame)
let board, bombs, tiles, revealed, flagged;
let revealedCount, flaggedCount, gameOver;
let seconds = 0;
let timerId = null;

// 3 cyfry jak w oryginale: 007, 042, a dla ujemnych np. -03
function formatCounter(n) {
  if (n < 0) {
    return "-" + String(Math.min(-n, 99)).padStart(2, "0");
  }
  return String(Math.min(n, 999)).padStart(3, "0");
}

function updateBombCounter() {
  bombCounterEl.textContent = formatCounter(BOMBS - flaggedCount);
}

function updateTimer() {
  timerEl.textContent = formatCounter(seconds);
}

function startTimer() {
  if (timerId !== null) return;
  timerId = setInterval(function () {
    seconds++;
    updateTimer();
  }, 1000);
}

function stopTimer() {
  clearInterval(timerId);
  timerId = null;
}

function newGame() {
  stopTimer();
  seconds = 0;
  updateTimer();
  restartEl.className = "smile";

  gameOver = false;
  revealedCount = 0;
  flaggedCount = 0;
  revealed = new Array(TILES).fill(false);
  flagged = new Array(TILES).fill(false);

  board = new Array(TILES).fill(0);
  bombs = [];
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

  boardEl.innerHTML = "";
  tiles = [];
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

  updateBombCounter();
}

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
  restartEl.className = "dead";
  revealAllBombs();
  setTimeout(function () {
    alert("Przegrałeś!");
  }, 50);
}

function reveal(i) {
  if (gameOver || flagged[i]) return;

  if (revealed[i]) {
    chord(i);
    return;
  }

  startTimer();

  if (revealTile(i)) {
    lose();
    return;
  }
  checkWin();
}

function chord(i) {
  if (board[i] === 0 || board[i] === 9) return;

  const around = neighbors(i);

  let flagCount = 0;
  for (const n of around) {
    if (flagged[n]) flagCount++;
  }

  if (flagCount !== board[i]) return;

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

  flagged[i] = !flagged[i];
  flaggedCount += flagged[i] ? 1 : -1;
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
    restartEl.className = "win";
    setTimeout(function () {
      alert("Wygrałeś! Czas: " + seconds + " s");
    }, 50);
  }
}

restartEl.addEventListener("click", newGame);

for (const button of levelButtons) {
  button.addEventListener("click", function () {
    setLevel(button.dataset.level);
  });
}

setLevel("easy");


// function getRndInteger(min, max) {
//   return Math.floor(Math.random() * (max - min) ) + min;
// }

// function neighbors(index) {
//   const result = [];

//   for (let i = -1; i < 2; i++) {
//     for (let j = -1; j < 2; j++) {
//       if (i == 0 && j == 0) {
//         continue;
//       }
//       if (index % COLUMNS == 0 && i == -1) {
//         continue;
//       } else if (index % COLUMNS == COLUMNS - 1 && i == 1) {
//         continue;
//       }

//       const n = index + j * COLUMNS + i;
//       if (0 <= n && n < TILES) {
//         result.push(n);
//       }
//     }
//   }
//   return result;
// }

// // let ROWS = 16;
// // let COLUMNS = 30;
// // let TILES = ROWS*COLUMNS;
// // let BOMBS = 99;

// // const boardEl = document.getElementById("board");
// // const bombCounterEl = document.getElementById("bombCounter");
// // const timerEl = document.getElementById("timer");
// // const restartEl = document.getElementById("restart");

// // boardEl.style.gridTemplateColumns = `repeat(${COLUMNS}, var(--tile-size))`;

// let ROWS = 9;
// let COLUMNS = 9;
// let TILES = ROWS*COLUMNS;
// let BOMBS = 10;

// const boardEl = document.getElementById("board");
// const bombCounterEl = document.getElementById("bombCounter");
// const timerEl = document.getElementById("timer");
// const restartEl = document.getElementById("restart");

// boardEl.style.gridTemplateColumns = `repeat(${COLUMNS}, var(--tile-size))`;




// // stan gry (ustawiany w newGame)
// let board, bombs, tiles, revealed, flagged;
// let revealedCount, flaggedCount, gameOver;
// let seconds = 0;
// let timerId = null;

// // 3 cyfry jak w oryginale: 007, 042, a dla ujemnych np. -03
// function formatCounter(n) {
//   if (n < 0) {
//     return "-" + String(Math.min(-n, 99)).padStart(2, "0");
//   }
//   return String(Math.min(n, 999)).padStart(3, "0");
// }

// function updateBombCounter() {
//   bombCounterEl.textContent = formatCounter(BOMBS - flaggedCount);
// }

// function updateTimer() {
//   timerEl.textContent = formatCounter(seconds);
// }

// function startTimer() {
//   if (timerId !== null) return;
//   timerId = setInterval(function () {
//     seconds++;
//     updateTimer();
//   }, 1000);
// }

// function stopTimer() {
//   clearInterval(timerId);
//   timerId = null;
// }

// function newGame() {
//   stopTimer();
//   seconds = 0;
//   updateTimer();
//   restartEl.className = "smile";

//   gameOver = false;
//   revealedCount = 0;
//   flaggedCount = 0;
//   revealed = new Array(TILES).fill(false);
//   flagged = new Array(TILES).fill(false);

//   board = new Array(TILES).fill(0);
//   bombs = [];
//   while (bombs.length < BOMBS) {
//     const position = getRndInteger(0, TILES);
//     if (!bombs.includes(position)) {
//       bombs.push(position);
//     }
//   }

//   for (const bomb of bombs) {
//     board[bomb] = 9;
//   }
//   for (const bomb of bombs) {
//     for (const n of neighbors(bomb)) {
//       if (board[n] != 9) {
//         board[n] += 1;
//       }
//     }
//   }

//   boardEl.innerHTML = "";
//   tiles = [];
//   for (let i = 0; i < TILES; i++) {
//     const tile = document.createElement("div");
//     tile.classList.add("tile");

//     tile.addEventListener("click", function () {
//       reveal(i);
//     });

//     tile.addEventListener("contextmenu", function (event) {
//       event.preventDefault();
//       toggleFlag(i);
//     });

//     boardEl.appendChild(tile);
//     tiles.push(tile);
//   }

//   updateBombCounter();
// }

// function showTile(i) {
//   revealed[i] = true;
//   revealedCount++;

//   const tile = tiles[i];
//   tile.classList.add("revealed");

//   if (board[i] > 0 && board[i] < 9) {
//     tile.textContent = board[i];
//     tile.classList.add("n" + board[i]);
//   }
// }

// function revealTile(i) {
//   if (revealed[i] || flagged[i]) return false;

//   if (board[i] === 9) {
//     tiles[i].classList.add("bomb");
//     return true;
//   }

//   const stack = [i];
//   while (stack.length > 0) {
//     const current = stack.pop();
//     if (revealed[current] || flagged[current]) continue;

//     showTile(current);

//     if (board[current] === 0) {
//       for (const n of neighbors(current)) {
//         if (!revealed[n]) {
//           stack.push(n);
//         }
//       }
//     }
//   }
//   return false;
// }

// function lose() {
//   gameOver = true;
//   stopTimer();
//   restartEl.className = "dead";
//   revealAllBombs();
//   setTimeout(function () {
//     alert("Przegrałeś!");
//   }, 50);
// }

// function reveal(i) {
//   if (gameOver || flagged[i]) return;

//   if (revealed[i]) {
//     chord(i);
//     return;
//   }

//   startTimer();

//   if (revealTile(i)) {
//     lose();
//     return;
//   }
//   checkWin();
// }

// function chord(i) {
//   if (board[i] === 0 || board[i] === 9) return;

//   const around = neighbors(i);

//   let flagCount = 0;
//   for (const n of around) {
//     if (flagged[n]) flagCount++;
//   }

//   if (flagCount !== board[i]) return;

//   let hitBomb = false;
//   for (const n of around) {
//     if (!flagged[n] && !revealed[n]) {
//       if (revealTile(n)) {
//         hitBomb = true;
//       }
//     }
//   }

//   if (hitBomb) {
//     lose();
//   } else {
//     checkWin();
//   }
// }

// function toggleFlag(i) {
//   if (gameOver || revealed[i]) return;

//   flagged[i] = !flagged[i];
//   flaggedCount += flagged[i] ? 1 : -1;
//   tiles[i].classList.toggle("flag", flagged[i]);
//   updateBombCounter();
// }

// function revealAllBombs() {
//   for (const b of bombs) {
//     tiles[b].classList.add("revealed", "mine");
//   }
// }

// function checkWin() {   
//   if (revealedCount === TILES - BOMBS) {
//     gameOver = true;
//     stopTimer();
//     restartEl.className = "win";
//     setTimeout(function () {
//       alert("Wygrałeś! Czas: " + seconds + " s");
//     }, 50);
//   }
// }

// restartEl.addEventListener("click", newGame);
// newGame();