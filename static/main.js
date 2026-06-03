// Client-side rendering and interaction for the Flask-backed Sudoku
// Adds a difficulty selector (easy/medium/hard) and a light/dark theme toggle.
const SIZE = 9;
let puzzle = [];
let currentDifficulty = 'medium';
let hintsUsed = 0;  // Track hints used in current game
let gameActive = false;

function getBoardState() {
  const boardDiv = document.getElementById('sudoku-board');
  const inputs = boardDiv.getElementsByTagName('input');
  const board = [];
  for (let i = 0; i < SIZE; i++) {
    board[i] = [];
    for (let j = 0; j < SIZE; j++) {
      const idx = i * SIZE + j;
      const value = inputs[idx].value;
      board[i][j] = value ? parseInt(value, 10) : 0;
    }
  }
  return board;
}

function isBoardComplete(board) {
  for (let i = 0; i < SIZE; i++) {
    for (let j = 0; j < SIZE; j++) {
      if (!board[i][j] || board[i][j] < 1 || board[i][j] > 9) {
        return false;
      }
    }
  }
  return true;
}

function setBoardDisabled(disabled) {
  const boardDiv = document.getElementById('sudoku-board');
  const inputs = boardDiv.getElementsByTagName('input');
  for (const input of inputs) {
    input.disabled = disabled || input.classList.contains('prefilled');
  }
}

function handleCellInput(e) {
  const input = e.target;
  const val = input.value.replace(/[^1-9]/g, '');
  input.value = val;

  if (!gameActive) {
    return;
  }

  const board = getBoardState();
  if (isBoardComplete(board)) {
    checkSolution();
  }
}

// Timer object: manages the game timer (starts on new game, stops when solved)
const gameTimer = {
  seconds: 0,
  intervalId: null,

  start() {
    // Start the timer, updating display every second
    if (this.intervalId !== null) return; // Already running
    this.intervalId = setInterval(() => {
      this.seconds += 1;
      this.updateDisplay();
    }, 1000);
  },

  stop() {
    // Stop the timer
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  },

  reset() {
    // Reset timer to 0 and stop
    this.stop();
    this.seconds = 0;
    this.updateDisplay();
  },

  updateDisplay() {
    // Format and display the elapsed time as MM:SS
    const minutes = Math.floor(this.seconds / 60);
    const secs = this.seconds % 60;
    const display = String(minutes).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
    const timerEl = document.getElementById('timer');
    if (timerEl) {
      timerEl.innerText = display;
    }
  }
};

// Leaderboard object: manages scores (add, sort, keep top 10, persist to localStorage)
const leaderboard = {
  scores: [],
  storageKey: 'sudoku-leaderboard',

  load() {
    // Load scores from localStorage; start with empty array if nothing saved
    const saved = localStorage.getItem(this.storageKey);
    this.scores = saved ? JSON.parse(saved) : [];
  },

  save() {
    // Save scores to localStorage
    localStorage.setItem(this.storageKey, JSON.stringify(this.scores));
  },

  addScore(name, time, difficulty, hintsUsed) {
    // Add a new score and keep only top 10
    this.scores.push({
      name: name || 'Anonymous',
      time: time,
      difficulty: difficulty,
      hints: hintsUsed
    });

    // Sort by time (ascending: lowest time = best)
    this.scores.sort((a, b) => a.time - b.time);

    // Keep only top 10
    if (this.scores.length > 10) {
      this.scores = this.scores.slice(0, 10);
    }

    this.save();
  },

  getScores() {
    // Return the current scores (already sorted)
    return this.scores;
  },

  isTopTen(time) {
    // Check if a time would make top 10
    if (this.scores.length < 10) return true;
    return time < this.scores[this.scores.length - 1].time;
  }
};

function createBoardElement() {
  const boardDiv = document.getElementById('sudoku-board');
  boardDiv.innerHTML = '';
  for (let i = 0; i < SIZE; i++) {
    const rowDiv = document.createElement('div');
    rowDiv.className = 'sudoku-row';
    for (let j = 0; j < SIZE; j++) {
      const input = document.createElement('input');
      input.type = 'text';
      input.maxLength = 1;
      input.className = 'sudoku-cell';
      input.dataset.row = i;
      input.dataset.col = j;
      input.addEventListener('input', handleCellInput);
      rowDiv.appendChild(input);
    }
    boardDiv.appendChild(rowDiv);
  }
}

function renderPuzzle(puz) {
  puzzle = puz;
  createBoardElement();
  const boardDiv = document.getElementById('sudoku-board');
  const inputs = boardDiv.getElementsByTagName('input');
  for (let i = 0; i < SIZE; i++) {
    for (let j = 0; j < SIZE; j++) {
      const idx = i * SIZE + j;
      const val = puzzle[i][j];
      const inp = inputs[idx];
      if (val !== 0) {
        inp.value = val;
        inp.disabled = true;
        inp.className += ' prefilled';
      } else {
        inp.value = '';
        inp.disabled = false;
      }
    }
  }
}

async function newGame(difficulty = null) {
  // If a difficulty is provided, send it as a query parameter so the
  // server returns a puzzle with the appropriate number of prefilled cells.
  let url = '/new';
  if (difficulty) {
    url += '?difficulty=' + encodeURIComponent(difficulty);
    currentDifficulty = difficulty;
    document.getElementById('difficulty').value = difficulty;
  }

  const res = await fetch(url);
  const data = await res.json();
  renderPuzzle(data.puzzle);
  document.getElementById('message').innerText = '';

  // Reset and start the timer when a new game begins
  gameTimer.reset();
  gameTimer.start();
  hintsUsed = 0;  // Reset hints counter for new game
  gameActive = true;
}

async function checkSolution() {
  const boardDiv = document.getElementById('sudoku-board');
  const inputs = boardDiv.getElementsByTagName('input');
  const board = [];
  for (let i = 0; i < SIZE; i++) {
    board[i] = [];
    for (let j = 0; j < SIZE; j++) {
      const idx = i * SIZE + j;
      const val = inputs[idx].value;
      board[i][j] = val ? parseInt(val, 10) : 0;
    }
  }
  const res = await fetch('/check', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({board})
  });
  const data = await res.json();
  const msg = document.getElementById('message');
  if (data.error) {
    msg.style.color = '#d32f2f';
    msg.innerText = data.error;
    return;
  }
  const incorrect = new Set(data.incorrect.map(x => x[0]*SIZE + x[1]));
  for (let idx = 0; idx < inputs.length; idx++) {
    const inp = inputs[idx];
    if (inp.disabled) continue;
    inp.className = 'sudoku-cell';
    if (incorrect.has(idx)) {
      inp.className = 'sudoku-cell incorrect';
    }
  }
  if (incorrect.size === 0) {
    msg.style.color = '#388e3c';
    msg.innerText = 'Congratulations! You solved it!';
    gameTimer.stop();
    gameActive = false;
    setBoardDisabled(true);
    showNameModal(gameTimer.seconds);
  } else {
    msg.style.color = '#d32f2f';
    msg.innerText = 'Some cells are incorrect.';
  }
}

async function getHint() {
  // Get the current board state from the UI
  const boardDiv = document.getElementById('sudoku-board');
  const inputs = boardDiv.getElementsByTagName('input');
  const board = [];
  for (let i = 0; i < SIZE; i++) {
    board[i] = [];
    for (let j = 0; j < SIZE; j++) {
      const idx = i * SIZE + j;
      const val = inputs[idx].value;
      board[i][j] = val ? parseInt(val, 10) : 0;
    }
  }

  // Call the /hint endpoint with the current board
  const res = await fetch('/hint', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({board})
  });
  const data = await res.json();
  const msg = document.getElementById('message');

  if (data.error) {
    msg.style.color = '#d32f2f';
    msg.innerText = data.error;
    return;
  }

  // Fill in the hinted cell with the correct value and disable it
  const {row, col, value} = data;
  const idx = row * SIZE + col;
  const hintedInput = inputs[idx];
  hintedInput.value = value;
  hintedInput.disabled = true;
  hintedInput.className = 'sudoku-cell hinted';
  hintsUsed += 1;  // Increment hints counter
  msg.style.color = '#1976d2';
  msg.innerText = `Hint given at row ${row + 1}, col ${col + 1}`;

  const currentBoard = getBoardState();
  if (isBoardComplete(currentBoard)) {
    checkSolution();
  }
}

function displayLeaderboard() {
  // Render the leaderboard table with current scores
  const tbody = document.getElementById('leaderboard-body');
  tbody.innerHTML = '';

  const scores = leaderboard.getScores();
  if (scores.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 10px;">No scores yet. Solve a puzzle to get started!</td></tr>';
    return;
  }

  scores.forEach((score, index) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${index + 1}</td>
      <td>${score.name}</td>
      <td>${String(Math.floor(score.time / 60)).padStart(2, '0')}:${String(score.time % 60).padStart(2, '0')}</td>
      <td>${score.difficulty}</td>
      <td>${score.hints}</td>
    `;
    tbody.appendChild(row);
  });
}

function showNameModal(time) {
  // Show modal to enter name for final score (only if it would make top 10)
  if (!leaderboard.isTopTen(time)) {
    // Time doesn't make top 10, don't show modal
    displayLeaderboard();
    return;
  }

  const modal = document.getElementById('name-modal');
  const nameInput = document.getElementById('player-name');
  nameInput.value = '';
  nameInput.focus();
  modal.classList.remove('hidden');

  // Save score when submit button clicked
  const submitBtn = document.getElementById('submit-name');
  const skipBtn = document.getElementById('skip-name');

  // Use arrow function and event delegation to avoid duplicate listeners
  const handleSubmit = () => {
    const name = nameInput.value.trim();
    leaderboard.addScore(name, time, currentDifficulty, hintsUsed);
    modal.classList.add('hidden');
    displayLeaderboard();
    submitBtn.removeEventListener('click', handleSubmit);
    skipBtn.removeEventListener('click', handleSkip);
    nameInput.removeEventListener('keypress', handleKeyPress);
  };

  const handleSkip = () => {
    modal.classList.add('hidden');
    displayLeaderboard();
    submitBtn.removeEventListener('click', handleSubmit);
    skipBtn.removeEventListener('click', handleSkip);
    nameInput.removeEventListener('keypress', handleKeyPress);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  submitBtn.addEventListener('click', handleSubmit);
  skipBtn.addEventListener('click', handleSkip);
  nameInput.addEventListener('keypress', handleKeyPress);
}

// Wire buttons
window.addEventListener('load', () => {
  document.getElementById('new-game').addEventListener('click', () => newGame(currentDifficulty));
  document.getElementById('hint').addEventListener('click', getHint);
  document.getElementById('check-solution').addEventListener('click', checkSolution);

  // Difficulty selector: start a new game when user changes difficulty
  const difficultySelect = document.getElementById('difficulty');
  difficultySelect.addEventListener('change', (e) => {
    const val = e.target.value;
    newGame(val);
  });

  // Theme toggle: persist choice in localStorage
  const themeToggle = document.getElementById('theme-toggle');
  function applyTheme(theme) {
    if (theme === 'dark') {
      document.body.classList.add('dark');
      themeToggle.innerText = 'Light Mode';
      themeToggle.setAttribute('aria-pressed', 'true');
    } else {
      document.body.classList.remove('dark');
      themeToggle.innerText = 'Dark Mode';
      themeToggle.setAttribute('aria-pressed', 'false');
    }
    localStorage.setItem('sudoku-theme', theme);
  }

  // Initialize theme from localStorage
  const savedTheme = localStorage.getItem('sudoku-theme') || 'light';
  applyTheme(savedTheme);
  themeToggle.addEventListener('click', () => {
    const next = document.body.classList.contains('dark') ? 'light' : 'dark';
    applyTheme(next);
  });

  // initialize with current difficulty
  const initDifficulty = difficultySelect.value || currentDifficulty;
  newGame(initDifficulty);

  // Load and display leaderboard
  leaderboard.load();
  displayLeaderboard();
});