// LocalStorage score management for ranking and best times

const STORAGE_KEY = 'cat_puzzle_rankings';

// Safe wrapper for localStorage access (preventing crash in file:// protocol when cookies/storage are blocked)
let memoryStorage = {};

function safeGetItem(key) {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    console.warn('LocalStorage access is blocked in this environment. Using in-memory fallback.', e);
    return memoryStorage[key] || null;
  }
}

function safeSetItem(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    console.warn('LocalStorage access is blocked in this environment. Saving in-memory.', e);
    memoryStorage[key] = value;
  }
}

window.RankingManager = {
  // Save a new score
  saveScore(name, difficulty, timeSeconds) {
    const rawData = safeGetItem(STORAGE_KEY);
    let rankings = [];
    if (rawData) {
      try {
        rankings = JSON.parse(rawData);
      } catch (e) {
        console.error('Error parsing rankings:', e);
      }
    }

    const newRecord = {
      name: name || '名無しの猫好き',
      difficulty: difficulty, // 'EASY' | 'NORMAL' | 'HARD'
      time: timeSeconds,
      date: new Date().toLocaleDateString('ja-JP', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      })
    };

    rankings.push(newRecord);
    safeSetItem(STORAGE_KEY, JSON.stringify(rankings));
    return newRecord;
  },

  // Get top 10 scores for a specific difficulty
  getTopScores(difficulty) {
    const rawData = safeGetItem(STORAGE_KEY);
    if (!rawData) return [];

    try {
      const rankings = JSON.parse(rawData);
      return rankings
        .filter(r => r.difficulty === difficulty)
        .sort((a, b) => a.time - b.time) // Shortest time first
        .slice(0, 10);
    } catch (e) {
      console.error('Error reading rankings:', e);
      return [];
    }
  },

  // Get best time for a specific difficulty
  getBestTime(difficulty) {
    const topScores = this.getTopScores(difficulty);
    return topScores.length > 0 ? topScores[0].time : null;
  },

  // Format seconds to MM:SS format
  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
};
