(() => {
  const tilesEl = document.getElementById('scramble-tiles');
  const answerEl = document.getElementById('scramble-answer');
  const clueEl = document.getElementById('scramble-clue');
  const statusEl = document.getElementById('scramble-status');
  const progressEl = document.getElementById('scramble-progress');
  const solvedEl = document.getElementById('scramble-solved');
  const submitButton = document.getElementById('scramble-submit');
  const shuffleButton = document.getElementById('scramble-shuffle');
  const clearButton = document.getElementById('scramble-clear');
  const skipButton = document.getElementById('scramble-skip');

  if (!tilesEl || !answerEl || !clueEl || !statusEl || !progressEl || !solvedEl || !submitButton || !shuffleButton || !clearButton || !skipButton) {
    return;
  }

  const rounds = [
    { answer: 'WORD', clue: 'A single meaningful unit of language.' },
    { answer: 'TILES', clue: 'Small pieces you arrange in a puzzle.' },
    { answer: 'BRAIN', clue: 'The organ that helps you think.' },
    { answer: 'SOLVE', clue: 'Figure out the answer to.' },
    { answer: 'GUESS', clue: 'A shot at the correct answer.' },
    { answer: 'TRACK', clue: 'A path or line to follow.' },
    { answer: 'SHIFT', clue: 'Move position slightly.' },
    { answer: 'FLAIR', clue: 'Distinctive style or elegance.' }
  ];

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

  function getRound() {
    return rounds[roundIndex % rounds.length];
  }

  function updateProgress() {
    progressEl.textContent = `${solvedCount}/${rounds.length} solved`;
  }

  function updateSolvedList() {
    solvedEl.innerHTML = '';

    if (!solvedWords.length) {
      const empty = document.createElement('li');
      empty.className = 'scramble-solved-empty';
      empty.textContent = 'No words solved yet.';
      solvedEl.appendChild(empty);
      return;
    }

    solvedWords.forEach((word, index) => {
      const item = document.createElement('li');
      item.className = 'scramble-solved-item';
      item.textContent = `${index + 1}. ${word}`;
      solvedEl.appendChild(item);
    });
  }

  function renderAnswer() {
    answerEl.innerHTML = '';
    const round = getRound();

    for (let index = 0; index < round.answer.length; index += 1) {
      const slot = document.createElement('div');
      slot.className = 'scramble-slot';
      slot.textContent = selectedLetters[index] || '';
      answerEl.appendChild(slot);
    }
  }

  function renderTiles() {
    tilesEl.innerHTML = '';

    currentTiles.forEach((letter, index) => {
      const button = document.createElement('button');
      button.className = 'scramble-tile';
      button.type = 'button';
      button.textContent = letter;
      button.disabled = !letter;
      button.addEventListener('click', () => {
        if (selectedLetters.length >= getRound().answer.length) {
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
  }

  function resetRound(keepSelection = false) {
    const round = getRound();
    clueEl.textContent = round.clue;
    currentTiles = shuffle(round.answer.split(''));
    if (!keepSelection) {
      selectedLetters = [];
    }
    renderTiles();
    renderAnswer();
  }

  function clearSelection() {
    selectedLetters = [];
    resetRound();
    setStatus('Selection cleared.');
  }

  function submitGuess() {
    const round = getRound();
    const guess = selectedLetters.join('');

    if (!guess.length) {
      setStatus('Pick some letters first.');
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
        selectedLetters = [];
        resetRound();
      }, 300);
      return;
    }

    setStatus('Not quite. Try again.');
  }

  function skipRound() {
    roundIndex = (roundIndex + 1) % rounds.length;
    selectedLetters = [];
    resetRound();
    setStatus('Skipped to the next clue.');
  }

  function shuffleSelection() {
    const round = getRound();
    currentTiles = shuffle(round.answer.split(''));
    selectedLetters = [];
    renderTiles();
    renderAnswer();
    setStatus('Tiles shuffled.');
  }

  answerEl.addEventListener('click', () => {
    if (!selectedLetters.length) {
      return;
    }

    const removed = selectedLetters.pop();
    const firstEmptyIndex = currentTiles.findIndex((tile) => !tile);
    if (firstEmptyIndex !== -1) {
      currentTiles[firstEmptyIndex] = removed;
    }
    renderTiles();
    renderAnswer();
    setStatus(`Removed ${removed}.`);
  });

  submitButton.addEventListener('click', submitGuess);
  shuffleButton.addEventListener('click', shuffleSelection);
  clearButton.addEventListener('click', clearSelection);
  skipButton.addEventListener('click', skipRound);

  updateProgress();
  updateSolvedList();
  resetRound();
})();