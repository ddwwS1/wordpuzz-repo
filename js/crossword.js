(() => {
  const gridEl = document.getElementById('crossword-grid');
  const acrossList = document.getElementById('across-clues');
  const downList = document.getElementById('down-clues');
  const statusEl = document.getElementById('crossword-status');
  const timerEl = document.getElementById('crossword-timer');
  const directionEl = document.getElementById('crossword-direction');
  const checkButton = document.getElementById('crossword-check');
  const clearButton = document.getElementById('crossword-clear');
  const revealButton = document.getElementById('crossword-reveal');

  if (!gridEl || !acrossList || !downList || !statusEl || !timerEl || !directionEl || !checkButton || !clearButton || !revealButton) {
    return;
  }

  const puzzleRows = ['BALL', 'AREA', 'LEAD', 'LADY'];
  const size = puzzleRows.length;
  const answerGrid = puzzleRows.map((row) => row.split(''));

  const acrossClues = [
    { number: 1, row: 0, col: 0, answer: 'BALL', clue: 'Round object used in many sports.' },
    { number: 2, row: 1, col: 0, answer: 'AREA', clue: 'A region or amount of surface.' },
    { number: 3, row: 2, col: 0, answer: 'LEAD', clue: 'To guide or direct.' },
    { number: 4, row: 3, col: 0, answer: 'LADY', clue: 'A polite term for a woman.' }
  ];

  const downClues = [
    { number: 1, row: 0, col: 0, answer: 'BALL', clue: 'Spherical toy or game object.' },
    { number: 2, row: 0, col: 1, answer: 'AREA', clue: 'Measurement of a flat space.' },
    { number: 3, row: 0, col: 2, answer: 'LEAD', clue: 'To go first and show the way.' },
    { number: 4, row: 0, col: 3, answer: 'LADY', clue: 'Formal title for a woman.' }
  ];

  const clues = {
    across: acrossClues,
    down: downClues
  };

  const cells = [];
  let activeDirection = 'across';
  let activeClue = acrossClues[0];
  let isSolved = false;

  let timerId = null;
  let startedAt = null;

  function getCell(row, col) {
    return cells.find((item) => item.row === row && item.col === col) || null;
  }

  function getCellsForClue(clue, direction) {
    const clueCells = [];
    for (let i = 0; i < clue.answer.length; i += 1) {
      const row = direction === 'across' ? clue.row : clue.row + i;
      const col = direction === 'across' ? clue.col + i : clue.col;
      const cell = getCell(row, col);
      if (cell) {
        clueCells.push(cell);
      }
    }
    return clueCells;
  }

  function startTimerIfNeeded() {
    if (startedAt !== null) {
      return;
    }

    startedAt = Date.now();
    timerId = window.setInterval(() => {
      const elapsedMs = Date.now() - startedAt;
      const totalSeconds = Math.floor(elapsedMs / 1000);
      const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
      const seconds = String(totalSeconds % 60).padStart(2, '0');
      timerEl.textContent = `${minutes}:${seconds}`;
    }, 250);
  }

  function stopTimer() {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  }

  function setStatus(message) {
    statusEl.textContent = message;
  }

  function setActive(row, col, direction = activeDirection) {
    activeDirection = direction;

    const nextClue = clues[direction].find((clue) => {
      const cellsForClue = getCellsForClue(clue, direction);
      return cellsForClue.some((cell) => cell.row === row && cell.col === col);
    }) || clues[direction][0];

    activeClue = nextClue;
    directionEl.textContent = direction.charAt(0).toUpperCase() + direction.slice(1);

    const activeCells = getCellsForClue(activeClue, activeDirection);

    cells.forEach((cell) => {
      cell.input.classList.toggle('is-active', cell.row === row && cell.col === col);
      cell.input.classList.toggle('is-word', activeCells.includes(cell));
    });

    const current = getCell(row, col);
    if (current) {
      current.input.focus();
      current.input.select();
    }

    highlightActiveClue();
  }

  function moveSelection(step) {
    if (!activeClue) {
      return;
    }

    const clueCells = getCellsForClue(activeClue, activeDirection);
    const activeIndex = clueCells.findIndex((cell) => cell.input.classList.contains('is-active'));
    const nextIndex = Math.max(0, Math.min(clueCells.length - 1, activeIndex + step));
    const nextCell = clueCells[nextIndex] || clueCells[0];

    setActive(nextCell.row, nextCell.col, activeDirection);
  }

  function markCellState(cell) {
    const value = cell.input.value.trim().toUpperCase();
    if (!value) {
      cell.input.classList.remove('is-correct', 'is-wrong');
      return;
    }

    const expected = answerGrid[cell.row][cell.col];
    if (value === expected) {
      cell.input.classList.add('is-correct');
      cell.input.classList.remove('is-wrong');
    } else {
      cell.input.classList.add('is-wrong');
      cell.input.classList.remove('is-correct');
    }
  }

  function evaluateProgress() {
    let filled = 0;
    let correct = 0;

    cells.forEach((cell) => {
      const value = cell.input.value.trim().toUpperCase();
      if (value) {
        filled += 1;
      }
      if (value && value === answerGrid[cell.row][cell.col]) {
        correct += 1;
      }
    });

    if (correct === size * size) {
      if (!isSolved) {
        isSolved = true;
        stopTimer();
        setStatus('Great solve. Crossword complete.');
      }
      return;
    }

    isSolved = false;
    if (filled === 0) {
      setStatus('Ready. Start typing to begin.');
      return;
    }

    setStatus(`Progress: ${correct}/${size * size} letters correct.`);
  }

  function renderClues() {
    acrossList.innerHTML = '';
    downList.innerHTML = '';

    acrossClues.forEach((clue) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.className = 'crossword-clue-btn';
      button.type = 'button';
      button.dataset.direction = 'across';
      button.dataset.number = String(clue.number);
      button.textContent = `${clue.number}. ${clue.clue}`;
      button.addEventListener('click', () => {
        setActive(clue.row, clue.col, 'across');
      });
      item.appendChild(button);
      acrossList.appendChild(item);
    });

    downClues.forEach((clue) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.className = 'crossword-clue-btn';
      button.type = 'button';
      button.dataset.direction = 'down';
      button.dataset.number = String(clue.number);
      button.textContent = `${clue.number}. ${clue.clue}`;
      button.addEventListener('click', () => {
        setActive(clue.row, clue.col, 'down');
      });
      item.appendChild(button);
      downList.appendChild(item);
    });
  }

  function highlightActiveClue() {
    const allClueButtons = document.querySelectorAll('.crossword-clue-btn');
    allClueButtons.forEach((button) => {
      const isMatch = button.dataset.direction === activeDirection && Number(button.dataset.number) === activeClue.number;
      button.classList.toggle('is-active', isMatch);
    });
  }

  function buildGrid() {
    gridEl.innerHTML = '';
    gridEl.style.setProperty('--crossword-size', String(size));

    for (let row = 0; row < size; row += 1) {
      for (let col = 0; col < size; col += 1) {
        const wrap = document.createElement('label');
        wrap.className = 'crossword-cell';

        const number = col === 0 ? row + 1 : row === 0 ? col + 1 : null;
        if (number !== null) {
          const marker = document.createElement('span');
          marker.className = 'crossword-cell-number';
          marker.textContent = String(number);
          wrap.appendChild(marker);
        }

        const input = document.createElement('input');
        input.className = 'crossword-cell-input';
        input.type = 'text';
        input.maxLength = 1;
        input.inputMode = 'text';
        input.autocomplete = 'off';
        input.spellcheck = false;
        input.setAttribute('aria-label', `Row ${row + 1} column ${col + 1}`);

        input.addEventListener('focus', () => {
          setActive(row, col, activeDirection);
        });

        input.addEventListener('click', () => {
          const isAlreadyActive = input.classList.contains('is-active');
          if (isAlreadyActive) {
            setActive(row, col, activeDirection === 'across' ? 'down' : 'across');
          } else {
            setActive(row, col, activeDirection);
          }
        });

        input.addEventListener('input', () => {
          const letter = (input.value || '').toUpperCase().replace(/[^A-Z]/g, '');
          input.value = letter;

          if (letter) {
            startTimerIfNeeded();
            moveSelection(1);
          }

          const cell = getCell(row, col);
          if (cell) {
            markCellState(cell);
          }
          evaluateProgress();
        });

        input.addEventListener('keydown', (event) => {
          if (event.key === 'Backspace' && !input.value) {
            event.preventDefault();
            moveSelection(-1);
            return;
          }

          if (event.key === 'ArrowRight') {
            event.preventDefault();
            setActive(row, Math.min(size - 1, col + 1), 'across');
            return;
          }

          if (event.key === 'ArrowLeft') {
            event.preventDefault();
            setActive(row, Math.max(0, col - 1), 'across');
            return;
          }

          if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActive(Math.min(size - 1, row + 1), col, 'down');
            return;
          }

          if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActive(Math.max(0, row - 1), col, 'down');
            return;
          }

          if (event.key === 'Tab') {
            event.preventDefault();
            moveSelection(event.shiftKey ? -1 : 1);
          }
        });

        wrap.appendChild(input);
        gridEl.appendChild(wrap);

        cells.push({ row, col, input });
      }
    }
  }

  checkButton.addEventListener('click', () => {
    cells.forEach(markCellState);
    evaluateProgress();
  });

  clearButton.addEventListener('click', () => {
    cells.forEach((cell) => {
      cell.input.value = '';
      cell.input.classList.remove('is-correct', 'is-wrong');
    });

    isSolved = false;
    stopTimer();
    startedAt = null;
    timerEl.textContent = '00:00';

    setActive(0, 0, 'across');
    evaluateProgress();
  });

  revealButton.addEventListener('click', () => {
    const activeCells = getCellsForClue(activeClue, activeDirection);
    activeCells.forEach((cell, index) => {
      const answer = activeDirection === 'across'
        ? activeClue.answer[index]
        : activeClue.answer[index];
      cell.input.value = answer;
      markCellState(cell);
    });
    startTimerIfNeeded();
    evaluateProgress();
  });

  renderClues();
  buildGrid();
  setActive(0, 0, 'across');
  evaluateProgress();
})();
