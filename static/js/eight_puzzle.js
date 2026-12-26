const gridEl = document.getElementById('eight-grid');
const movesEl = document.getElementById('puzzle-moves');
const manhattanEl = document.getElementById('puzzle-manhattan');
const exploredEl = document.getElementById('puzzle-explored');
const timeEl = document.getElementById('puzzle-time');

let board = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 0],
];
let moveCount = 0;
let isAnimating = false;

function computeManhattan(b) {
  let dist = 0;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const val = b[r][c];
      if (val === 0) continue;
      const tr = Math.floor((val - 1) / 3);
      const tc = (val - 1) % 3;
      dist += Math.abs(r - tr) + Math.abs(c - tc);
    }
  }
  return dist;
}

function isGoal(b) {
  return computeManhattan(b) === 0;
}

function findZero(b) {
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (b[r][c] === 0) return [r, c];
    }
  }
  return [2, 2];
}

function renderBoard() {
  gridEl.innerHTML = '';
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const val = board[r][c];
      const tile = document.createElement('div');
      tile.className = 'puzzle-tile';
      if (val === 0) {
        tile.classList.add('tile-empty');
      } else {
        tile.textContent = String(val);
        const targetVal = r * 3 + c + 1;
        if (val === targetVal) {
          tile.classList.add('tile-correct');
        }
        tile.addEventListener('click', () => trySlide(r, c));
      }
      gridEl.appendChild(tile);
    }
  }
  movesEl.textContent = String(moveCount);
  manhattanEl.textContent = String(computeManhattan(board));
}

function trySlide(r, c) {
  if (isAnimating) return;
  const [zr, zc] = findZero(board);
  if (Math.abs(r - zr) + Math.abs(c - zc) !== 1) return;

  board[zr][zc] = board[r][c];
  board[r][c] = 0;
  moveCount++;
  renderBoard();

  if (isGoal(board)) {
    window.AIBrain.recordSolve('eightPuzzleSolved');
    window.AIBrain.showToast(`🎉 8-Puzzle solved in ${moveCount} moves!`, 'success');
  }
}

async function generatePuzzle() {
  if (isAnimating) return;
  const difficulty = document.getElementById('puzzle-diff').value;
  try {
    const resp = await fetch('/api/eight-puzzle/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ difficulty }),
    });
    const data = await resp.json();
    board = data.board;
    moveCount = 0;
    exploredEl.textContent = '—';
    timeEl.textContent = '—';
    renderBoard();
  } catch {
    window.AIBrain.showToast('Failed to generate 8-Puzzle', 'error');
  }
}

async function solveWithAStar(singleStepOnly = false) {
  if (isAnimating) return;
  if (isGoal(board)) {
    window.AIBrain.showToast('Puzzle is already solved!', 'info');
    return;
  }

  try {
    const resp = await fetch('/api/eight-puzzle/solve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ board }),
    });
    const data = await resp.json();
    if (!resp.ok || !data.states || data.states.length < 2) {
      window.AIBrain.showToast(data.error || 'Could not solve puzzle', 'error');
      return;
    }

    exploredEl.textContent = data.nodes_explored;
    timeEl.textContent = `${data.time_ms} ms`;

    if (singleStepOnly) {
      board = data.states[1];
      moveCount++;
      renderBoard();
      window.AIBrain.showToast(`AI Hint: ${data.moves[0]}`, 'ai');
      if (isGoal(board)) {
        window.AIBrain.recordSolve('eightPuzzleSolved');
      }
      return;
    }

    isAnimating = true;
    for (let i = 1; i < data.states.length; i++) {
      board = data.states[i];
      moveCount++;
      renderBoard();
      await new Promise((res) => setTimeout(res, 220));
    }
    isAnimating = false;
    window.AIBrain.recordSolve('eightPuzzleSolved');
    window.AIBrain.showToast(`A* solved in ${data.steps} optimal moves (${data.nodes_explored} nodes)!`, 'success');
  } catch {
    isAnimating = false;
    window.AIBrain.showToast('Failed to solve 8-Puzzle', 'error');
  }
}

window.addEventListener('keydown', (e) => {
  if (isAnimating) return;
  const [zr, zc] = findZero(board);
  if (e.key === 'ArrowUp' && zr < 2) trySlide(zr + 1, zc);
  else if (e.key === 'ArrowDown' && zr > 0) trySlide(zr - 1, zc);
  else if (e.key === 'ArrowLeft' && zc < 2) trySlide(zr, zc + 1);
  else if (e.key === 'ArrowRight' && zc > 0) trySlide(zr, zc - 1);
});

document.getElementById('puzzle-gen').addEventListener('click', generatePuzzle);
document.getElementById('puzzle-hint').addEventListener('click', () => solveWithAStar(true));
document.getElementById('puzzle-solve').addEventListener('click', () => solveWithAStar(false));

generatePuzzle();
