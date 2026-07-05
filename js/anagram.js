(() => {
  const tilesEl = document.getElementById('anagram-tiles');
  const answerEl = document.getElementById('anagram-answer');
  const clueEl = document.getElementById('anagram-clue');
  const statusEl = document.getElementById('anagram-status');
  const progressEl = document.getElementById('anagram-progress');
  const solvedEl = document.getElementById('anagram-solved');
  const submitButton = document.getElementById('anagram-submit');
  const shuffleButton = document.getElementById('anagram-shuffle');
  const clearButton = document.getElementById('anagram-clear');
  const skipButton = document.getElementById('anagram-skip');

  if (!tilesEl || !answerEl || !clueEl || !statusEl || !progressEl || !solvedEl || !submitButton || !shuffleButton || !clearButton || !skipButton) {
    return;
  }

  const rounds = [
    { answer: 'PLANET', clue: 'A body orbiting a star.' },
    { answer: 'PUZZLE', clue: 'A problem designed to be solved.' },
    { answer: 'ORANGE', clue: 'A citrus fruit and color.' },
    { answer: 'SCRIPT', clue: 'A set of written instructions.' },
    { answer: 'MATRIX', clue: 'A rectangular grid of numbers.' },
    { answer: 'TRAIL', clue: 'A path or marked route.' }
  ];

  const maxSlots = 8;
  let roundIndex = 0;
  let currentTiles = [];
  let selectedLetters = [];
  let solvedCount = 0;
  let solvedWords = [];

  function setStatus(message) {
    statusEl.textContent = message;
  }

  function shuffle(values) {
    const next = values.slice();
    for (let index = next.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
    }
    return next;
  }

  function getCurrentRound() {
    return rounds[roundIndex % rounds.length];
  }

  function updateProgress() {
    progressEl.textContent = `${solvedCount}/${rounds.length} solved`;
  }

  function updateSolvedList() {
    solvedEl.innerHTML = '';

    solvedWords.forEach((word, index) => {
      const item = document.createElement('li');
      item.className = 'anagram-solved-item';
      item.textContent = `${index + 1}. ${word}`;
      solvedEl.appendChild(item);
    });

    if (!solvedWords.length) {
      const item = document.createElement('li');
      item.className = 'anagram-solved-empty';
      item.textContent = 'No words solved yet.';
      solvedEl.appendChild(item);
    }
  }

  function renderAnswer() {
    answerEl.innerHTML = '';
    const round = getCurrentRound();

    for (let index = 0; index < round.answer.length; index += 1) {
      const slot = document.createElement('div');
      slot.className = 'anagram-slot';
      slot.textContent = selectedLetters[index] || '';
      answerEl.appendChild(slot);
    }
  }

  function renderTiles() {
    tilesEl.innerHTML = '';

    currentTiles.forEach((letter, index) => {
      const button = document.createElement('button');
      button.className = 'anagram-tile';
      button.type = 'button';
      button.textContent = letter;
      button.dataset.index = String(index);
      button.addEventListener('click', () => {
        if (selectedLetters.length >= getCurrentRound().answer.length) {
          setStatus('Clear a letter before adding another one.');
          return;
        }

        selectedLetters.push(letter);
        currentTiles[index] = '';
        renderTiles();
        renderAnswer();
        setStatus(`Added ${letter}.`);
      });
      tilesEl.appendChild(button);
    });

    const tileButtons = tilesEl.querySelectorAll('.anagram-tile');
    tileButtons.forEach((button, index) => {
      const letter = currentTiles[index];
      button.disabled = !letter;
      button.classList.toggle('is-used', !letter);
    });
  }

  function loadRound() {
    const round = getCurrentRound();
    clueEl.textContent = round.clue;
    selectedLetters = [];
    currentTiles = shuffle(round.answer.split(''));
    renderAnswer();
    renderTiles();
    setStatus('Ready. Build the word from the tiles.');
  }

  function restoreCurrentTilesFromSelection() {
    const round = getCurrentRound();
    const baseTiles = round.answer.split('');
    currentTiles = shuffle(baseTiles);

    selectedLetters.forEach((letter) => {
      const tileIndex = currentTiles.indexOf(letter);
      if (tileIndex !== -1) {
        currentTiles[tileIndex] = '';
      }
    });

    renderTiles();
    renderAnswer();
  }

  function clearSelection() {
    const round = getCurrentRound();
    currentTiles = shuffle(round.answer.split(''));
    selectedLetters = [];
    renderTiles();
    renderAnswer();
    setStatus('Selection cleared.');
  }

  function submitGuess() {
    const round = getCurrentRound();
    const guess = selectedLetters.join('');

    if (!guess.length) {
      setStatus('Pick some tiles first.');
      return;
    }

    if (guess === round.answer) {
      solvedCount += 1;
      solvedWords.push(round.answer);
      updateProgress();
      updateSolvedList();
      setStatus(`Solved: ${round.answer}.`);
      roundIndex = (roundIndex + 1) % rounds.length;
      window.setTimeout(() => {
        loadRound();
      }, 350);
      return;
    }

    setStatus('Not quite. Try again.');
  }

  function skipRound() {
    roundIndex = (roundIndex + 1) % rounds.length;
    loadRound();
    setStatus('Skipped to the next clue.');
  }

  function popSelection() {
    if (!selectedLetters.length) {
      return;
    }

    const removed = selectedLetters.pop();
    const firstEmptyIndex = currentTiles.findIndex((tile) => !tile);
    if (firstEmptyIndex !== -1) {
      currentTiles[firstEmptyIndex] = removed;
    } else {
      currentTiles.push(removed);
    }
    renderTiles();
    renderAnswer();
    setStatus(`Removed ${removed}.`);
  }

  answerEl.addEventListener('click', popSelection);
  submitButton.addEventListener('click', submitGuess);
  shuffleButton.addEventListener('click', () => {
    const round = getCurrentRound();
    currentTiles = shuffle(round.answer.split(''));
    selectedLetters = [];
    renderTiles();
    renderAnswer();
    setStatus('Tiles shuffled.');
  });
  clearButton.addEventListener('click', clearSelection);
  skipButton.addEventListener('click', skipRound);

  updateProgress();
  updateSolvedList();
  loadRound();
})();