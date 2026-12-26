document.addEventListener('DOMContentLoaded', () => {
  const pegs = { A: [], B: [], C: [] };
  const pegElements = {
    A: document.getElementById('pegA'),
    B: document.getElementById('pegB'),
    C: document.getElementById('pegC'),
  };

  const startBtn = document.getElementById('start-hanoi');
  const pauseBtn = document.getElementById('pause-hanoi');
  const stepBtn = document.getElementById('step-hanoi');
  const resetBtn = document.getElementById('reset-hanoi');
  const numInput = document.getElementById('num-disks');
  const speedSelect = document.getElementById('hanoi-speed');
  const movesEl = document.getElementById('hanoi-moves');
  const optimalEl = document.getElementById('hanoi-optimal');
  const modeEl = document.getElementById('hanoi-mode');
  const logEl = document.getElementById('hanoi-log');

  let numDisks = 4;
  let moveCount = 0;
  let selectedPeg = null;
  let aiQueue = [];
  let aiRunning = false;
  let aiPaused = false;
  let runToken = 0;

  function setupDisks() {
    runToken++;
    aiRunning = false;
    aiPaused = false;
    aiQueue = [];
    selectedPeg = null;
    moveCount = 0;

    numDisks = Math.max(1, Math.min(8, parseInt(numInput.value, 10) || 3));
    numInput.value = numDisks;

    for (const pegId of ['A', 'B', 'C']) {
      pegElements[pegId].classList.remove('peg-selected');
      const label = pegId === 'A' ? 'Peg A (Start)' : pegId === 'B' ? 'Peg B (Aux)' : 'Peg C (Goal)';
      pegElements[pegId].innerHTML = `<span class="peg-label">${label}</span>`;
      pegs[pegId] = [];
    }

    for (let i = numDisks; i >= 1; i--) {
      const disk = document.createElement('div');
      disk.className = `disk disk-${i}`;
      disk.dataset.size = i;
      disk.textContent = i;
      pegElements.A.appendChild(disk);
      pegs.A.push(disk);
    }

    updatePositions();
    movesEl.textContent = '0';
    optimalEl.textContent = String(2 ** numDisks - 1);
    modeEl.textContent = 'Manual Play';
    pauseBtn.disabled = true;
    pauseBtn.textContent = '⏸ Pause';
    logEl.innerHTML = 'Ready! Click a peg to move its top disk, or press AI Auto-Solve.';
  }

  function updatePositions() {
    for (const [pegId, disks] of Object.entries(pegs)) {
      disks.forEach((disk, idx) => {
        disk.style.bottom = `${idx * 26}px`;
        disk.classList.remove('disk-lifted');
      });
    }
  }

  function appendLog(text) {
    const line = document.createElement('div');
    line.textContent = text;
    if (logEl.textContent.startsWith('Ready!')) logEl.innerHTML = '';
    logEl.prepend(line);
  }

  function executeMove(from, to) {
    if (pegs[from].length === 0) return false;
    const movingDisk = pegs[from][pegs[from].length - 1];
    const topTarget = pegs[to][pegs[to].length - 1];

    if (topTarget && parseInt(movingDisk.dataset.size, 10) > parseInt(topTarget.dataset.size, 10)) {
      window.AIBrain.showToast('Invalid move: cannot place a larger disk on a smaller disk!', 'error');
      return false;
    }

    pegs[from].pop();
    pegs[to].push(movingDisk);
    pegElements[to].appendChild(movingDisk);
    moveCount++;
    movesEl.textContent = String(moveCount);
    updatePositions();
    appendLog(`Move #${moveCount}: Disk ${movingDisk.dataset.size} (${from} → ${to})`);

    if (pegs.C.length === numDisks) {
      window.AIBrain.recordSolve('hanoiSolved');
      const optimal = 2 ** numDisks - 1;
      window.AIBrain.showToast(`🎉 Solved in ${moveCount} moves (Optimal: ${optimal})!`, 'success');
    }
    return true;
  }

  // Manual click-to-move
  for (const pegId of ['A', 'B', 'C']) {
    pegElements[pegId].addEventListener('click', () => {
      if (aiRunning && !aiPaused) return;

      if (!selectedPeg) {
        if (pegs[pegId].length === 0) return;
        selectedPeg = pegId;
        pegElements[pegId].classList.add('peg-selected');
        pegs[pegId][pegs[pegId].length - 1].classList.add('disk-lifted');
      } else if (selectedPeg === pegId) {
        pegElements[pegId].classList.remove('peg-selected');
        updatePositions();
        selectedPeg = null;
      } else {
        pegElements[selectedPeg].classList.remove('peg-selected');
        executeMove(selectedPeg, pegId);
        selectedPeg = null;
      }
    });
  }

  async function fetchAIMoves() {
    const resp = await fetch('/api/hanoi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ disks: numDisks }),
    });
    const data = await resp.json();
    return data.moves || [];
  }

  async function runAIAutoSolve() {
    setupDisks();
    const myToken = runToken;
    aiRunning = true;
    aiPaused = false;
    modeEl.textContent = 'AI Auto-Solve';
    pauseBtn.disabled = false;

    aiQueue = await fetchAIMoves();
    while (aiQueue.length > 0 && myToken === runToken) {
      if (aiPaused) {
        await new Promise((r) => setTimeout(r, 100));
        continue;
      }
      const [from, to] = aiQueue.shift();
      executeMove(from, to);
      const delay = parseInt(speedSelect.value, 10);
      await new Promise((r) => setTimeout(r, delay));
    }

    if (myToken === runToken) {
      aiRunning = false;
      pauseBtn.disabled = true;
      modeEl.textContent = 'Completed';
    }
  }

  async function stepAI() {
    if (!aiQueue.length && pegs.C.length < numDisks && !aiRunning) {
      setupDisks();
      aiQueue = await fetchAIMoves();
      modeEl.textContent = 'AI Step Mode';
    }
    if (aiQueue.length > 0) {
      const [from, to] = aiQueue.shift();
      executeMove(from, to);
    }
  }

  startBtn.addEventListener('click', runAIAutoSolve);
  pauseBtn.addEventListener('click', () => {
    if (!aiRunning) return;
    aiPaused = !aiPaused;
    pauseBtn.textContent = aiPaused ? '▶ Resume' : '⏸ Pause';
    modeEl.textContent = aiPaused ? 'Paused' : 'AI Auto-Solve';
  });
  stepBtn.addEventListener('click', stepAI);
  resetBtn.addEventListener('click', setupDisks);
  numInput.addEventListener('change', setupDisks);

  setupDisks();
});
