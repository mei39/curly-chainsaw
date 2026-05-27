const sfx = window.sfx;
const Puzzle = window.Puzzle;
const RankingManager = window.RankingManager;

// Game state variables
let currentPuzzle = null;
let gameTimer = null;
let elapsedTime = 0;
let movesCount = 0;
let hintsUsed = 0;
let maxHints = Infinity;
let currentDifficulty = 'EASY';
let isGameActive = false;

const DIFFICULTY_SETTINGS = {
  EASY: { rows: 6, cols: 6, image: 'images/easy_cat.png', hints: Infinity, label: 'EASY (36ピース)' },
  NORMAL: { rows: 10, cols: 10, image: 'images/normal_cat.png', hints: 5, label: 'NORMAL (100ピース)' },
  HARD: { rows: 20, cols: 20, image: 'images/hard_cat.png', hints: 3, label: 'HARD (400ピース)' }
};

// DOM Elements (assigned on init)
let screens = {};
let modals = {};
let btnStart = null;
let btnRanking = null;
let btnBackTitle = null;
let selectDifficulty = null;
let displayTimer = null;
let displayMoves = null;
let displayPercent = null;
let displayDifficulty = null;
let displayBestTime = null;
let btnPause = null;
let btnResume = null;
let btnRestart = null;
let btnHint = null;
let hintCountLabel = null;
let boardContainer = null;
let puzzleWorkspace = null;
let hintOverlayImg = null;
let clearTimeSpan = null;
let clearMovesSpan = null;
let inputPlayerName = null;
let btnSaveScore = null;
let rankingDiffSelect = null;
let rankingTableBody = null;

// Initialize game
function init() {
  screens = {
    title: document.getElementById('title-screen'),
    game: document.getElementById('game-screen'),
    ranking: document.getElementById('ranking-screen')
  };

  modals = {
    pause: document.getElementById('pause-modal'),
    clear: document.getElementById('clear-modal')
  };

  btnStart = document.getElementById('btn-start');
  btnRanking = document.getElementById('btn-ranking');
  btnBackTitle = document.getElementById('btn-back-title');
  selectDifficulty = document.getElementById('difficulty-select');

  displayTimer = document.getElementById('display-timer');
  displayMoves = document.getElementById('display-moves');
  displayPercent = document.getElementById('display-percent');
  displayDifficulty = document.getElementById('display-difficulty');
  displayBestTime = document.getElementById('display-best-time');

  btnPause = document.getElementById('btn-pause');
  btnResume = document.getElementById('btn-resume');
  btnRestart = document.getElementById('btn-restart');
  btnHint = document.getElementById('btn-hint');
  hintCountLabel = document.getElementById('hint-count');

  boardContainer = document.getElementById('board-container');
  puzzleWorkspace = document.getElementById('puzzle-workspace');
  hintOverlayImg = document.getElementById('hint-overlay-img');

  clearTimeSpan = document.getElementById('clear-time');
  clearMovesSpan = document.getElementById('clear-moves');
  inputPlayerName = document.getElementById('player-name');
  btnSaveScore = document.getElementById('btn-save-score');

  rankingDiffSelect = document.getElementById('ranking-diff-select');
  rankingTableBody = document.getElementById('ranking-table-body');

  setupEventListeners();
  updateBestTimeDisplay('EASY');
}

function setupEventListeners() {
  // Screen transitions
  btnStart.addEventListener('click', () => {
    sfx.playClick();
    startGame(selectDifficulty.value);
  });

  btnRanking.addEventListener('click', () => {
    sfx.playClick();
    showRankingScreen();
  });

  btnBackTitle.addEventListener('click', () => {
    sfx.playClick();
    showScreen('title');
  });

  // Game UI
  btnPause.addEventListener('click', () => {
    sfx.playClick();
    pauseGame();
  });

  btnResume.addEventListener('click', () => {
    sfx.playClick();
    resumeGame();
  });

  btnRestart.addEventListener('click', () => {
    sfx.playClick();
    restartGame();
  });

  // Hint button press-and-hold logic
  btnHint.addEventListener('pointerdown', (e) => {
    if (!isGameActive || currentPuzzle.isPaused) return;
    showHint();
  });

  // Release hint on pointerup, pointerleave, pointercancel
  const hideHintHandler = () => {
    hideHint();
  };
  btnHint.addEventListener('pointerup', hideHintHandler);
  btnHint.addEventListener('pointerleave', hideHintHandler);
  btnHint.addEventListener('pointercancel', hideHintHandler);

  // Score save
  btnSaveScore.addEventListener('click', () => {
    sfx.playClick();
    saveAndShowRanking();
  });

  // Ranking Screen tab switch
  rankingDiffSelect.addEventListener('change', () => {
    sfx.playClick();
    renderRankingTable(rankingDiffSelect.value);
  });
}

function showScreen(screenId) {
  Object.keys(screens).forEach(key => {
    if (key === screenId) {
      screens[key].classList.remove('hidden');
    } else {
      screens[key].classList.add('hidden');
    }
  });

  // Reset states
  if (screenId !== 'game') {
    stopTimer();
    isGameActive = false;
  }
}

// Start a new game
function startGame(difficulty) {
  currentDifficulty = difficulty;
  const settings = DIFFICULTY_SETTINGS[difficulty];
  
  elapsedTime = 0;
  movesCount = 0;
  hintsUsed = 0;
  maxHints = settings.hints;
  isGameActive = true;

  // Setup UI
  displayDifficulty.textContent = settings.label;
  displayTimer.textContent = '00:00';
  displayMoves.textContent = '0';
  displayPercent.textContent = '0%';
  
  updateBestTimeDisplay(difficulty);
  updateHintButtonUI();
  
  // Set hint image source
  hintOverlayImg.src = settings.image;
  hintOverlayImg.style.opacity = '0';

  // Instantiate Puzzle
  currentPuzzle = new Puzzle(puzzleWorkspace, {
    rows: settings.rows,
    cols: settings.cols,
    imageSrc: settings.image,
    onProgress: (locked, total) => {
      const pct = Math.floor((locked / total) * 100);
      displayPercent.textContent = `${pct}%`;
    },
    onMove: () => {
      movesCount++;
      displayMoves.textContent = movesCount;
    },
    onComplete: () => {
      endGame(true);
    }
  });

  currentPuzzle.start();
  showScreen('game');
  modals.pause.classList.add('hidden');
  modals.clear.classList.add('hidden');
  
  // Start timer
  startTimer();
}

// Restart current game (re-shuffle same difficulty)
function restartGame() {
  if (!currentPuzzle) return;
  elapsedTime = 0;
  movesCount = 0;
  hintsUsed = 0;
  
  displayTimer.textContent = '00:00';
  displayMoves.textContent = '0';
  displayPercent.textContent = '0%';
  updateHintButtonUI();
  
  hintOverlayImg.style.opacity = '0';
  
  currentPuzzle.initPuzzle();
  currentPuzzle.setPaused(false);
  
  modals.pause.classList.add('hidden');
  modals.clear.classList.add('hidden');
  
  startTimer();
}

// Timer functions
function startTimer() {
  stopTimer();
  gameTimer = setInterval(() => {
    elapsedTime++;
    displayTimer.textContent = RankingManager.formatTime(elapsedTime);
  }, 1000);
}

function stopTimer() {
  if (gameTimer) {
    clearInterval(gameTimer);
    gameTimer = null;
  }
}

// Pause / Resume
function pauseGame() {
  if (!isGameActive || currentPuzzle.isPaused) return;
  stopTimer();
  currentPuzzle.setPaused(true);
  modals.pause.classList.remove('hidden');
}

function resumeGame() {
  if (!isGameActive || !currentPuzzle.isPaused) return;
  startTimer();
  currentPuzzle.setPaused(false);
  modals.pause.classList.add('hidden');
}

// Hint System
let isHinting = false;
function showHint() {
  if (isHinting) return;
  
  // Check limit
  if (currentDifficulty !== 'EASY' && hintsUsed >= maxHints) {
    return;
  }

  isHinting = true;
  hintOverlayImg.style.opacity = '0.4';

  if (currentDifficulty !== 'EASY') {
    hintsUsed++;
    updateHintButtonUI();
  }
}

function hideHint() {
  if (!isHinting) return;
  isHinting = false;
  hintOverlayImg.style.opacity = '0';
}

function updateHintButtonUI() {
  if (currentDifficulty === 'EASY') {
    btnHint.disabled = false;
    hintCountLabel.textContent = '無限';
  } else {
    const remaining = maxHints - hintsUsed;
    hintCountLabel.textContent = `${remaining}回`;
    if (remaining <= 0) {
      btnHint.disabled = true;
    } else {
      btnHint.disabled = false;
    }
  }
}

function updateBestTimeDisplay(difficulty) {
  const bestTime = RankingManager.getBestTime(difficulty);
  if (bestTime !== null) {
    displayBestTime.textContent = RankingManager.formatTime(bestTime);
  } else {
    displayBestTime.textContent = '--:--';
  }
}

// Game completed
function endGame(completed) {
  stopTimer();
  isGameActive = false;
  
  if (completed) {
    // Show completed overlay with original image at full opacity
    hintOverlayImg.style.opacity = '1';
    
    // Disable pieces interactions
    currentPuzzle.setPaused(true);
    
    // Play sounds
    sfx.playMeow();
    setTimeout(() => {
      sfx.playClearFanfare();
    }, 400);

    // Confetti effect
    triggerConfetti();

    // Fill clear modal details
    clearTimeSpan.textContent = RankingManager.formatTime(elapsedTime);
    clearMovesSpan.textContent = movesCount;
    inputPlayerName.value = '';
    
    // Display clear modal after a slight delay for aesthetics
    setTimeout(() => {
      modals.clear.classList.remove('hidden');
    }, 1500);
  }
}

function triggerConfetti() {
  if (typeof window.confetti === 'function') {
    const duration = 3 * 1000;
    const end = Date.now() + duration;

    (function frame() {
      window.confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#ffe3e3', '#ffd2d2', '#ffbcbc', '#ff9f9f', '#ffc8a2']
      });
      window.confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#ffe3e3', '#ffd2d2', '#ffbcbc', '#ff9f9f', '#ffc8a2']
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    }());
  }
}

// Score submission
function saveAndShowRanking() {
  const name = inputPlayerName.value.trim();
  RankingManager.saveScore(name, currentDifficulty, elapsedTime);
  
  modals.clear.classList.add('hidden');
  showRankingScreen(currentDifficulty);
}

// Ranking Screen Control
function showRankingScreen(difficulty = 'EASY') {
  rankingDiffSelect.value = difficulty;
  renderRankingTable(difficulty);
  showScreen('ranking');
}

function renderRankingTable(difficulty) {
  const scores = RankingManager.getTopScores(difficulty);
  rankingTableBody.innerHTML = '';

  if (scores.length === 0) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td colspan="4" class="no-records">記録がありません。最初のクリア者になりましょう！🐾</td>';
    rankingTableBody.appendChild(tr);
    return;
  }

  scores.forEach((score, index) => {
    const tr = document.createElement('tr');
    
    // Add crown/medal styling to top 3
    let rankText = index + 1;
    if (index === 0) rankText = '👑';
    else if (index === 1) rankText = '🥈';
    else if (index === 2) rankText = '🥉';

    tr.innerHTML = `
      <td><span class="rank-badge">${rankText}</span></td>
      <td class="player-name-cell">${escapeHTML(score.name)}</td>
      <td class="time-cell">${RankingManager.formatTime(score.time)}</td>
      <td class="date-cell">${score.date}</td>
    `;
    rankingTableBody.appendChild(tr);
  });
}

function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

// Document Ready
document.addEventListener('DOMContentLoaded', () => {
  init();
});
