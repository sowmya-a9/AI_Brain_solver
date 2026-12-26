const canvas = document.getElementById('maze-canvas');
const ctx = canvas.getContext('2d');
let mazeGrid = [];
let cellSize = 20;
let isAnimating = false;
let animToken = 0;
let isDrawing = false;
let drawMode = 1; // 1 = wall, 0 = erase

function computeCellSize(rows, cols) {
  const maxW = Math.min(window.innerWidth - 90, 920);
  return Math.max(12, Math.min(24, Math.floor(maxW / cols)));
}

function drawBaseMaze() {
  if (!mazeGrid.length) return;
  const rows = mazeGrid.length;
  const cols = mazeGrid[0].length;
  cellSize = computeCellSize(rows, cols);
  canvas.width = cols * cellSize;
  canvas.height = rows * cellSize;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = mazeGrid[r][c] === 1 ? '#818cf8' : '#ffffff';
      ctx.fillRect(c * cellSize, r * cellSize, cellSize, cellSize);
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.14)';
      ctx.strokeRect(c * cellSize, r * cellSize, cellSize, cellSize);
    }
  }
  drawEndpoints(rows, cols);
}

function drawEndpoints(rows, cols) {
  const pad = Math.max(2, Math.floor(cellSize * 0.15));
  ctx.fillStyle = '#3b82f6';
  ctx.fillRect(pad, pad, cellSize - pad * 2, cellSize - pad * 2);

  ctx.fillStyle = '#f43f5e';
  ctx.fillRect((cols - 1) * cellSize + pad, (rows - 1) * cellSize + pad, cellSize - pad * 2, cellSize - pad * 2);
}

function colorCell(r, c, color, padRatio = 0.12) {
  const pad = Math.max(1, Math.floor(cellSize * padRatio));
  ctx.fillStyle = color;
  ctx.fillRect(c * cellSize + pad, r * cellSize + pad, cellSize - pad * 2, cellSize - pad * 2);
}

async function generate() {
  animToken++;
  isAnimating = false;
  const rows = parseInt(document.getElementById('maze-rows').value, 10);
  const cols = parseInt(document.getElementById('maze-cols').value, 10);
  const style = document.getElementById('maze-style').value;

  try {
    const resp = await fetch('/api/maze/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows, cols, style }),
    });
    const data = await resp.json();
    mazeGrid = data.maze;
    document.getElementById('maze-explored').textContent = '—';
    document.getElementById('maze-length').textContent = '—';
    document.getElementById('maze-time').textContent = '—';
    drawBaseMaze();
  } catch {
    window.AIBrain.showToast('Failed to generate maze', 'error');
  }
}

async function solve() {
  if (!mazeGrid.length) return;
  animToken++;
  const myToken = animToken;
  isAnimating = true;
  drawBaseMaze();

  const algoSelect = document.getElementById('maze-algo');
  const algo = algoSelect.value;
  const speed = parseInt(document.getElementById('maze-speed').value, 10);
  document.getElementById('maze-algo-label').textContent = algo.toUpperCase();

  try {
    const resp = await fetch('/api/maze/solve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ maze: mazeGrid, algo }),
    });
    const data = await resp.json();

    document.getElementById('maze-explored').textContent = data.nodes_explored;
    document.getElementById('maze-length').textContent = data.path_length || 'No Path';
    document.getElementById('maze-time').textContent = `${data.time_ms} ms`;

    const rows = mazeGrid.length;
    const cols = mazeGrid[0].length;

    // Animate visited frontier
    const visited = data.visited || [];
    if (speed === 0) {
      for (const [r, c] of visited) {
        colorCell(r, c, 'rgba(6, 182, 212, 0.45)', 0.08);
      }
    } else {
      const batch = speed <= 8 ? 3 : 1;
      for (let i = 0; i < visited.length; i += batch) {
        if (myToken !== animToken) return;
        for (let j = i; j < Math.min(i + batch, visited.length); j++) {
          const [r, c] = visited[j];
          colorCell(r, c, 'rgba(6, 182, 212, 0.48)', 0.08);
        }
        drawEndpoints(rows, cols);
        await new Promise((res) => setTimeout(res, speed));
      }
    }

    // Animate final path
    const path = data.path || [];
    if (path.length === 0) {
      isAnimating = false;
      drawEndpoints(rows, cols);
      window.AIBrain.showToast('No path exists between Start and Goal!', 'error');
      return;
    }

    for (const [r, c] of path) {
      if (myToken !== animToken) return;
      colorCell(r, c, '#10b981', 0.16);
      if (speed > 0) {
        await new Promise((res) => setTimeout(res, Math.max(8, speed)));
      }
    }
    drawEndpoints(rows, cols);
    isAnimating = false;
    window.AIBrain.recordSolve('mazesSolved');
    window.AIBrain.showToast(`${algo.toUpperCase()} found path of ${path.length} steps (explored ${data.nodes_explored} nodes)`, 'success');
  } catch {
    isAnimating = false;
    window.AIBrain.showToast('Failed to solve maze', 'error');
  }
}

// Interactive wall drawing
function getCellFromMouse(e) {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const c = Math.floor(x / cellSize);
  const r = Math.floor(y / cellSize);
  if (r < 0 || c < 0 || r >= mazeGrid.length || c >= mazeGrid[0].length) return null;
  if ((r === 0 && c === 0) || (r === mazeGrid.length - 1 && c === mazeGrid[0].length - 1)) return null;
  return [r, c];
}

canvas.addEventListener('mousedown', (e) => {
  if (isAnimating) return;
  const cell = getCellFromMouse(e);
  if (!cell) return;
  isDrawing = true;
  const [r, c] = cell;
  drawMode = mazeGrid[r][c] === 1 ? 0 : 1;
  mazeGrid[r][c] = drawMode;
  drawBaseMaze();
});

canvas.addEventListener('mousemove', (e) => {
  if (!isDrawing || isAnimating) return;
  const cell = getCellFromMouse(e);
  if (!cell) return;
  const [r, c] = cell;
  if (mazeGrid[r][c] !== drawMode) {
    mazeGrid[r][c] = drawMode;
    drawBaseMaze();
  }
});

window.addEventListener('mouseup', () => {
  isDrawing = false;
});

document.getElementById('maze-gen').addEventListener('click', generate);
document.getElementById('maze-solve').addEventListener('click', solve);
document.getElementById('maze-clear-path').addEventListener('click', () => {
  animToken++;
  isAnimating = false;
  drawBaseMaze();
});

generate();
