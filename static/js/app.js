// Shared UI utilities: Theme Toggle, Toast Notifications, and LocalStorage Stats

(function () {
  const THEME_KEY = 'ai_brain_theme_v2';
  const STATS_KEY = 'ai_brain_stats';

  function getStats() {
    try {
      return JSON.parse(localStorage.getItem(STATS_KEY)) || {
        totalSolved: 0,
        sudokuSolved: 0,
        mazesSolved: 0,
        tttWins: 0,
        hanoiSolved: 0,
        eightPuzzleSolved: 0,
      };
    } catch {
      return { totalSolved: 0, sudokuSolved: 0, mazesSolved: 0, tttWins: 0, hanoiSolved: 0, eightPuzzleSolved: 0 };
    }
  }

  function saveStats(stats) {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    updateGlobalCounter();
  }

  function recordSolve(category) {
    const stats = getStats();
    stats.totalSolved = (stats.totalSolved || 0) + 1;
    if (category && typeof stats[category] === 'number') {
      stats[category] += 1;
    }
    saveStats(stats);
  }

  function updateGlobalCounter() {
    const el = document.getElementById('global-solved-count');
    if (el) {
      el.textContent = getStats().totalSolved || 0;
    }
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  }

  function showToast(message, type = 'info', duration = 3200) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icons = { success: '✅', error: '⚠️', info: '💡', ai: '🤖' };
    toast.innerHTML = `<span class="toast-icon">${icons[type] || '💡'}</span><span class="toast-msg">${message}</span>`;
    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('show'));

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  window.AIBrain = {
    showToast,
    getStats,
    recordSolve,
  };

  document.addEventListener('DOMContentLoaded', () => {
    const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
    applyTheme(savedTheme);
    updateGlobalCounter();

    const toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const cur = document.documentElement.getAttribute('data-theme') || 'dark';
        applyTheme(cur === 'dark' ? 'light' : 'dark');
      });
    }
  });
})();
