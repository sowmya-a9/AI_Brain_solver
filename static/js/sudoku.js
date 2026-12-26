let isAnimating = false;
let clueMask = Array.from({ length: 9 }, () => Array(9).fill(false));

function createSudokuGrid() {
  const table = document.getElementById('sudoku-table');
  table.innerHTML = '';
  for (let r = 0; r < 9; r++) {
    const tr = document.createElement('tr');
    for (let c = 0; c < 9; c++) {
      const td = document.createElement('td');
      if (c === 2 || c === 5) td.classList.add('box-right');
      if (r === 2 || r === 5) td.classList.add('box-bottom');

      const inp = document.createElement('input');
      inp.type = 'text';
      inp.inputMode = 'numeric';
      inp.maxLength = 1;
      inp.dataset.row = r;
      inp.dataset.col = c;

      inp.addEventListener('input', (e) => {
        const val = e.target.value.replace(/[^1-9]/g, '');
        e.target.value = val;
        td.classList.remove('cell-solved', 'cell-hint');
        validateConflicts();
        updateMetrics();
      });

      td.appendChild(inp);
      tr.appendChild(td);
    }
    table.appendChild(tr);
  }
}

function getCell(r, c) {
  const rows = document.querySelectorAll('#sudoku-table tr');
  return rows[r].children[c];
}

function readBoard() {
  const rows = [...document.querySelectorAll('#sudoku-table tr')];
  return rows.map((tr) =>
    [...tr.querySelectorAll('input')].map((inp) => {
      const v = parseInt(inp.value, 10);
      return Number.isNaN(v) ? 0 : v;
    })
  );
}

function fillBoard(board, markAsClues = false) {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const td = getCell(r, c);
      const inp = td.querySelector('input');
      const val = board[r][c];
      inp.value = val === 0 ? '' : String(val);

      td.classList.remove('cell-clue', 'cell-solved', 'cell-hint', 'cell-conflict');
      if (markAsClues) {
        clueMask[r][c] = val !== 0;
        inp.readOnly = val !== 0;
        if (val !== 0) td.classList.add('cell-clue');
      } else {
        if (clueMask[r][c]) {
          td.classList.add('cell-clue');
          inp.readOnly = true;
        } else {
          inp.readOnly = false;
          if (val !== 0) td.classList.add('cell-solved');
        }
      }
    }
  }
  validateConflicts();
  updateMetrics();
}

function validateConflicts() {
  const board = readBoard();
  let conflictCount = 0;

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      getCell(r, c).classList.remove('cell-conflict');
    }
  }

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const val = board[r][c];
      if (val === 0) continue;
      let hasConflict = false;

      for (let k = 0; k < 9; k++) {
        if (k !== c && board[r][k] === val) hasConflict = true;
        if (k !== r && board[k][c] === val) hasConflict = true;
      }
      const br = Math.floor(r / 3) * 3;
      const bc = Math.floor(c / 3) * 3;
      for (let i = br; i < br + 3; i++) {
        for (let j = bc; j < bc + 3; j++) {
          if ((i !== r || j !== c) && board[i][j] === val) hasConflict = true;
        }
      }
      if (hasConflict) {
        getCell(r, c).classList.add('cell-conflict');
        conflictCount++;
      }
    }
  }

  document.getElementById('sudoku-conflicts').textContent = conflictCount;
  return conflictCount;
}

function updateMetrics() {
  const board = readBoard();
  const empty = board.flat().filter((v) => v === 0).length;
  document.getElementById('sudoku-empty').textContent = empty;
}

async function generatePuzzle() {
  if (isAnimating) return;
  const difficulty = document.getElementById('sudoku-diff').value;
  try {
    const resp = await fetch('/api/sudoku/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ difficulty }),
    });
    const data = await resp.json();
    fillBoard(data.puzzle, true);
    document.getElementById('sudoku-time').textContent = '—';
    document.getElementById('sudoku-steps').textContent = '—';
    window.AIBrain.showToast(`Generated ${difficulty} Sudoku puzzle`, 'info');
  } catch {
    window.AIBrain.showToast('Failed to generate puzzle', 'error');
  }
}

async function requestHint() {
  if (isAnimating) return;
  const board = readBoard();
  try {
    const resp = await fetch('/api/sudoku/hint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ board }),
    });
    const data = await resp.json();
    if (!resp.ok || !data.hint) {
      window.AIBrain.showToast(data.error || 'No hint available', 'error');
      return;
    }
    const { row, col, value } = data.hint;
    const td = getCell(row, col);
    td.querySelector('input').value = String(value);
    td.classList.add('cell-hint');
    validateConflicts();
    updateMetrics();
    window.AIBrain.showToast(`Hint: placed ${value} at row ${row + 1}, col ${col + 1}`, 'ai');
  } catch {
    window.AIBrain.showToast('Could not fetch hint', 'error');
  }
}

async function solveWithAI() {
  if (isAnimating) return;
  const board = readBoard();
  const animate = document.getElementById('animate-sudoku').checked;

  try {
    const resp = await fetch('/api/sudoku', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ board, record_steps: animate }),
    });
    const data = await resp.json();
    if (!resp.ok || !data.solution) {
      window.AIBrain.showToast(data.error || 'No solution found', 'error');
      return;
    }

    document.getElementById('sudoku-time').textContent = `${data.time_ms} ms`;

    if (animate && data.steps && data.steps.length > 0) {
      isAnimating = true;
      const steps = data.steps;
      document.getElementById('sudoku-steps').textContent = steps.length;
      const delay = steps.length > 250 ? 6 : 16;

      for (const [r, c, val] of steps) {
        const td = getCell(r, c);
        const inp = td.querySelector('input');
        inp.value = val === 0 ? '' : String(val);
        td.classList.toggle('cell-solved', val !== 0);
        await new Promise((res) => setTimeout(res, delay));
      }
      isAnimating = false;
    } else {
      document.getElementById('sudoku-steps').textContent = 'Instant';
    }

    fillBoard(data.solution, false);
    window.AIBrain.recordSolve('sudokuSolved');
    window.AIBrain.showToast(`Sudoku solved in ${data.time_ms} ms!`, 'success');
  } catch {
    isAnimating = false;
    window.AIBrain.showToast('Error solving Sudoku', 'error');
  }
}

function clearBoard() {
  if (isAnimating) return;
  clueMask = Array.from({ length: 9 }, () => Array(9).fill(false));
  const empty = Array.from({ length: 9 }, () => Array(9).fill(0));
  fillBoard(empty, false);
  document.getElementById('sudoku-time').textContent = '—';
  document.getElementById('sudoku-steps').textContent = '—';
}

document.getElementById('gen-sudoku').addEventListener('click', generatePuzzle);
document.getElementById('hint-sudoku').addEventListener('click', requestHint);
document.getElementById('solve-sudoku').addEventListener('click', solveWithAI);
document.getElementById('clear-sudoku').addEventListener('click', clearBoard);

createSudokuGrid();
generatePuzzle();
