const sizeSelect = document.getElementById('ttt-size');
const diffSelect = document.getElementById('ttt-difficulty');
const playerSelect = document.getElementById('ttt-player');
const container = document.getElementById('ttt-container');
const statusBanner = document.getElementById('ttt-status');
const resetBtn = document.getElementById('ttt-reset');
const undoBtn = document.getElementById('ttt-undo');

let size = 3;
let aiPlayer = 'O';
let humanPlayer = 'X';
let board = [];
let history = [];
let gameOver = false;
let isThinking = false;
let winLine = [];
const scores = { human: 0, draw: 0, ai: 0 };

function updateScoreboard() {
  document.getElementById('score-human').textContent = scores.human;
  document.getElementById('score-draw').textContent = scores.draw;
  document.getElementById('score-ai').textContent = scores.ai;
}

function checkLocalWinner() {
  const s = size;
  const b = board;
  for (let i = 0; i < s; i++) {
    if (b[i][0] !== '' && b[i].every((v) => v === b[i][0])) {
      return { winner: b[i][0], line: Array.from({ length: s }, (_, j) => [i, j]) };
    }
    if (b[0][i] !== '' && Array.from({ length: s }, (_, j) => b[j][i]).every((v) => v === b[0][i])) {
      return { winner: b[0][i], line: Array.from({ length: s }, (_, j) => [j, i]) };
    }
  }
  if (b[0][0] !== '' && Array.from({ length: s }, (_, i) => b[i][i]).every((v) => v === b[0][0])) {
    return { winner: b[0][0], line: Array.from({ length: s }, (_, i) => [i, i]) };
  }
  if (b[0][s - 1] !== '' && Array.from({ length: s }, (_, i) => b[i][s - 1 - i]).every((v) => v === b[0][s - 1])) {
    return { winner: b[0][s - 1], line: Array.from({ length: s }, (_, i) => [i, s - 1 - i]) };
  }
  if (b.flat().every((v) => v !== '')) {
    return { winner: 'draw', line: [] };
  }
  return { winner: null, line: [] };
}

function handleGameEnd(winner, line) {
  gameOver = true;
  winLine = line || [];
  renderBoard();

  if (winner === 'draw') {
    scores.draw += 1;
    statusBanner.textContent = "🤝 It's a Draw!";
    window.AIBrain.showToast("Round ended in a draw!", 'info');
  } else if (winner === humanPlayer) {
    scores.human += 1;
    statusBanner.textContent = `🎉 You (${humanPlayer}) Win!`;
    window.AIBrain.recordSolve('tttWins');
    window.AIBrain.showToast('You defeated the AI!', 'success');
  } else {
    scores.ai += 1;
    statusBanner.textContent = `🤖 AI (${aiPlayer}) Wins!`;
    window.AIBrain.showToast(`AI (${aiPlayer}) won this round`, 'ai');
  }
  updateScoreboard();
}

async function triggerAIMove() {
  if (gameOver) return;
  isThinking = true;
  statusBanner.textContent = `🤖 AI (${aiPlayer}) is thinking...`;

  try {
    const resp = await fetch('/api/tictactoe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        board,
        player: aiPlayer,
        size,
        difficulty: diffSelect.value,
      }),
    });
    const data = await resp.json();
    document.getElementById('ttt-nodes').textContent = data.nodes_evaluated ?? '—';
    document.getElementById('ttt-time').textContent = `${data.time_ms ?? 0} ms`;

    if (data.move) {
      const [mr, mc] = data.move;
      board[mr][mc] = aiPlayer;
    }

    isThinking = false;
    if (data.winner) {
      handleGameEnd(data.winner, data.win_line);
    } else {
      statusBanner.textContent = `Your turn (${humanPlayer})`;
      renderBoard();
    }
  } catch {
    isThinking = false;
    statusBanner.textContent = `Your turn (${humanPlayer})`;
    window.AIBrain.showToast('AI move failed', 'error');
  }
}

function renderBoard() {
  container.innerHTML = '';
  const grid = document.createElement('div');
  grid.className = 'ttt-board';
  grid.style.gridTemplateColumns = `repeat(${size}, auto)`;

  const winSet = new Set(winLine.map(([r, c]) => `${r},${c}`));

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cell = document.createElement('div');
      cell.className = 'ttt-cell';
      const val = board[r][c];
      cell.textContent = val;

      if (val) {
        cell.classList.add('taken', `mark-${val}`);
      }
      if (winSet.has(`${r},${c}`)) {
        cell.classList.add('win-cell');
      }

      cell.addEventListener('click', async () => {
        if (gameOver || isThinking || board[r][c] !== '') return;
        history.push(board.map((row) => [...row]));
        board[r][c] = humanPlayer;
        renderBoard();

        const local = checkLocalWinner();
        if (local.winner) {
          handleGameEnd(local.winner, local.line);
          return;
        }
        await triggerAIMove();
      });

      grid.appendChild(cell);
    }
  }
  container.appendChild(grid);
}

async function initBoard() {
  size = parseInt(sizeSelect.value, 10);
  aiPlayer = playerSelect.value;
  humanPlayer = aiPlayer === 'X' ? 'O' : 'X';
  board = Array.from({ length: size }, () => Array.from({ length: size }, () => ''));
  history = [];
  gameOver = false;
  isThinking = false;
  winLine = [];
  document.getElementById('ttt-nodes').textContent = '—';
  document.getElementById('ttt-time').textContent = '—';
  renderBoard();

  if (aiPlayer === 'X') {
    await triggerAIMove();
  } else {
    statusBanner.textContent = `Your turn (${humanPlayer})`;
  }
}

undoBtn.addEventListener('click', () => {
  if (isThinking || history.length === 0) return;
  board = history.pop();
  gameOver = false;
  winLine = [];
  statusBanner.textContent = `Your turn (${humanPlayer})`;
  renderBoard();
});

sizeSelect.addEventListener('change', initBoard);
playerSelect.addEventListener('change', initBoard);
diffSelect.addEventListener('change', initBoard);
resetBtn.addEventListener('click', initBoard);

updateScoreboard();
initBoard();
