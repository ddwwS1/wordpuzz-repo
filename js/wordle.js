(() => {
  const boardEl = document.getElementById('wordle-board');
  const keyboardEl = document.getElementById('wordle-keyboard');
  const clueEl = document.getElementById('wordle-clue');
  const statusEl = document.getElementById('wordle-status');
  const progressEl = document.getElementById('wordle-progress');
  const solvedEl = document.getElementById('wordle-solved');
  const submitButton = document.getElementById('wordle-submit');
  const clearButton = document.getElementById('wordle-clear');
  const shuffleButton = document.getElementById('wordle-shuffle');
  const skipButton = document.getElementById('wordle-skip');

  if (!boardEl || !keyboardEl || !clueEl || !statusEl || !progressEl || !solvedEl || !submitButton || !clearButton || !shuffleButton || !skipButton) {
    return;
  }

  const rows = 6;
  const cols = 5;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const rounds = [
    { answer: 'BRICK', clue: 'A sturdy building block.' },
    { answer: 'MANGO', clue: 'A tropical fruit.' },
    { answer: 'STORM', clue: 'A rough patch of weather.' },
    { answer: 'PLANT', clue: 'Something you can grow.' },
    { answer: 'CROWN', clue: 'A royal headpiece.' },
    { answer: 'SOUND', clue: 'What you hear.' }
  ];

  let roundIndex = 0;
  let solvedCount = 0;
  let solvedWords = [];
  let currentGuess = '';
  let guessedRows = [];
  let currentBoardRows = [];

  function shuffle(values) {
    const next = values.slice();
    for (let index = next.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
    }
    return next;
  }

  function getRound() {
    return rounds[roundIndex % rounds.length];
  }

  function setStatus(message) {
    statusEl.textContent = message;
  }

  function updateProgress() {
    progressEl.textContent = `${solvedCount}/${rounds.length} solved`;
  }

  function updateSolvedList() {
    solvedEl.innerHTML = '';

    if (!solvedWords.length) {
      const item = document.createElement('li');
      item.className = 'wordle-solved-empty';
      item.textContent = 'No words solved yet.';
      solvedEl.appendChild(item);
      return;
    }

    solvedWords.forEach((word, index) => {
      const item = document.createElement('li');
      item.className = 'wordle-solved-item';
      item.textContent = `${index + 1}. ${word}`;
      solvedEl.appendChild(item);
    });
  }

  function evaluateGuess(guess, answer) {
    const result = Array(cols).fill('absent');
    const remaining = answer.split('');

    for (let index = 0; index < cols; index += 1) {
      if (guess[index] === answer[index]) {
        result[index] = 'correct';
        remaining[index] = null;
      }
    }

    for (let index = 0; index < cols; index += 1) {
      if (result[index] === 'correct') {
        continue;
      }

      const letterIndex = remaining.indexOf(guess[index]);
      if (letterIndex !== -1) {
        result[index] = 'present';
        remaining[letterIndex] = null;
      }
    }

    return result;
  }

  function buildBoard() {
    boardEl.innerHTML = '';
    currentBoardRows = [];

    for (let rowIndex = 0; rowIndex < rows; rowIndex += 1) {
      const rowEl = document.createElement('div');
      rowEl.className = 'wordle-row';
      const cells = [];

      for (let colIndex = 0; colIndex < cols; colIndex += 1) {
        const cell = document.createElement('div');
        cell.className = 'wordle-cell';
        cell.textContent = '';
        rowEl.appendChild(cell);
        cells.push(cell);
      }

      boardEl.appendChild(rowEl);
      currentBoardRows.push(cells);
    }
  }

  function buildKeyboard() {
    keyboardEl.innerHTML = '';
    const keyRows = [
      ['Q','W','E','R','T','Y','U','I','O','P'],
      ['A','S','D','F','G','H','J','K','L'],
      ['Enter','Z','X','C','V','B','N','M','⌫']
    ];

    keyRows.forEach((row) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'wordle-key-row';

      row.forEach((key) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `wordle-key ${key === 'Enter' || key === '⌫' ? 'is-wide' : ''}`;
        button.textContent = key;
        button.addEventListener('click', () => handleKey(key));
        rowEl.appendChild(button);
      });

      keyboardEl.appendChild(rowEl);
    });
  }

  function renderCurrentGuess() {
    const rowIndex = guessedRows.length;
    const cells = currentBoardRows[rowIndex];
    if (!cells) {
      return;
    }

    for (let index = 0; index < cols; index += 1) {
      cells[index].textContent = currentGuess[index] || '';
      cells[index].className = 'wordle-cell';
    }
  }

  function applyEvaluation(rowIndex, guess, evaluation) {
    const cells = currentBoardRows[rowIndex];
    evaluation.forEach((state, index) => {
      const cell = cells[index];
      cell.classList.add(`is-${state}`);
      cell.textContent = guess[index];
    });
  }

  function resetRound({ keepSolved = false } = {}) {
    const round = getRound();
    clueEl.textContent = round.clue;
    currentGuess = '';
    guessedRows = [];
    buildBoard();
    buildKeyboard();
    if (!keepSolved) {
      updateProgress();
    }
    setStatus('Ready. Type a five-letter guess.');
  }

  function clearGuess() {
    currentGuess = '';
    renderCurrentGuess();
    setStatus('Guess cleared.');
  }

  function submitGuess() {
    const round = getRound();
    const guess = currentGuess.toUpperCase();

    if (guess.length !== cols) {
      setStatus('Enter a five-letter word.');
      return;
    }

    if (!/^[A-Z]+$/.test(guess)) {
      setStatus('Use letters only.');
      return;
    }

    const rowIndex = guessedRows.length;
    const evaluation = evaluateGuess(guess, round.answer);
    applyEvaluation(rowIndex, guess, evaluation);
    guessedRows.push({ guess, evaluation });

    if (guess === round.answer) {
      solvedCount += 1;
      solvedWords.push(round.answer);
      updateProgress();
      updateSolvedList();
      setStatus(`Solved: ${round.answer}.`);
      roundIndex = (roundIndex + 1) % rounds.length;
      window.setTimeout(() => {
        resetRound();
      }, 350);
      return;
    }

    if (guessedRows.length >= rows) {
      setStatus(`Out of guesses. The word was ${round.answer}.`);
      roundIndex = (roundIndex + 1) % rounds.length;
      window.setTimeout(() => {
        resetRound();
      }, 700);
      return;
    }

    currentGuess = '';
    setStatus('Try again.');
  }

  function skipRound() {
    roundIndex = (roundIndex + 1) % rounds.length;
    resetRound();
    setStatus('Skipped to the next clue.');
  }

  function shuffleRound() {
    const round = getRound();
    clueEl.textContent = round.clue;
    currentGuess = '';
    guessedRows = [];
    buildBoard();
    buildKeyboard();
    setStatus('Board refreshed.');
  }

  function handleKey(key) {
    if (key === 'Enter') {
      submitGuess();
      return;
    }

    if (key === '⌫') {
      currentGuess = currentGuess.slice(0, -1);
      renderCurrentGuess();
      setStatus('Letter removed.');
      return;
    }

    if (currentGuess.length >= cols) {
      setStatus('Word already filled.');
      return;
    }

    currentGuess += key;
    renderCurrentGuess();
    setStatus(`Added ${key}.`);
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleKey('Enter');
      return;
    }

    if (event.key === 'Backspace') {
      event.preventDefault();
      handleKey('⌫');
      return;
    }

    if (/^[a-z]$/i.test(event.key)) {
      handleKey(event.key.toUpperCase());
    }
  });

  submitButton.addEventListener('click', submitGuess);
  clearButton.addEventListener('click', clearGuess);
  shuffleButton.addEventListener('click', shuffleRound);
  skipButton.addEventListener('click', skipRound);

  updateProgress();
  updateSolvedList();
  resetRound();
})();