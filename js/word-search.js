(() => {
  const gridEl = document.getElementById('wordsearch-grid');
  const statusEl = document.getElementById('wordsearch-status');
  const timerEl = document.getElementById('wordsearch-timer');
  const progressEl = document.getElementById('wordsearch-progress');
  const listEl = document.getElementById('wordsearch-list');
  const clearButton = document.getElementById('wordsearch-clear');
  const resetButton = document.getElementById('wordsearch-reset');
  const revealButton = document.getElementById('wordsearch-reveal');

  if (!gridEl || !statusEl || !timerEl || !progressEl || !listEl || !clearButton || !resetButton || !revealButton) {
    return;
  }

  const size = 8;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const words = [
    { word: 'PUZZLE', start: [0, 0], dir: [0, 1] },
    { word: 'GRID', start: [2, 0], dir: [1, 1] },
    { word: 'CLUE', start: [7, 0], dir: [0, 1] },
    { word: 'SEARCH', start: [6, 6], dir: [-1, 0] },
    { word: 'WORD', start: [3, 7], dir: [1, 0] },
    { word: 'FIND', start: [4, 4], dir: [0, 1] }
  ];

  const board = Array.from({ length: size }, () => Array(size).fill(''));
  const cells = [];
  const foundWords = new Set();
  const wordCoords = new Map();

  let trace = [];
  let dragStart = null;
  let isMouseDown = false;
  let dragMoved = false;
  let suppressClick = false;
  let clickAnchor = null;

  let timerId = null;
  let startedAt = null;

  function setStatus(message) {
    statusEl.textContent = message;
  }

  function startTimerIfNeeded() {
    if (startedAt !== null) {
      return;
    }
    startedAt = Date.now();
    timerId = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      const minutes = String(Math.floor(elapsed / 60)).padStart(2, '0');
      const seconds = String(elapsed % 60).padStart(2, '0');
      timerEl.textContent = `${minutes}:${seconds}`;
    }, 250);
  }

  function stopTimer() {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  }

  function inBounds(row, col) {
    return row >= 0 && row < size && col >= 0 && col < size;
  }

  function coordKey(row, col) {
    return `${row}:${col}`;
  }

  function placeWords() {
    words.forEach(({ word, start, dir }) => {
      const [startRow, startCol] = start;
      const [dr, dc] = dir;
      const coords = [];

      for (let i = 0; i < word.length; i += 1) {
        const row = startRow + dr * i;
        const col = startCol + dc * i;
        if (!inBounds(row, col)) {
          return;
        }
        const current = board[row][col];
        const letter = word[i];
        if (current && current !== letter) {
          return;
        }
        coords.push([row, col]);
      }

      coords.forEach(([row, col], index) => {
        board[row][col] = word[index];
      });

      wordCoords.set(word, coords.map(([row, col]) => coordKey(row, col)));
    });

    for (let row = 0; row < size; row += 1) {
      for (let col = 0; col < size; col += 1) {
        if (!board[row][col]) {
          board[row][col] = alphabet[Math.floor(Math.random() * alphabet.length)];
        }
      }
    }
  }

  function buildList() {
    listEl.innerHTML = '';
    words.forEach(({ word }) => {
      const item = document.createElement('li');
      item.className = 'wordsearch-word';
      item.dataset.word = word;
      item.textContent = word;
      listEl.appendChild(item);
    });
  }

  function getCell(row, col) {
    return cells.find((cell) => cell.row === row && cell.col === col) || null;
  }

  function clearTraceVisuals() {
    cells.forEach(({ el }) => {
      el.classList.remove('is-trace');
    });
  }

  function renderTrace() {
    clearTraceVisuals();
    trace.forEach(({ row, col }) => {
      const cell = getCell(row, col);
      if (cell) {
        cell.el.classList.add('is-trace');
      }
    });
  }

  function updateProgress() {
    const total = words.length;
    const found = foundWords.size;
    progressEl.textContent = `${found}/${total} found`;

    if (found === total) {
      setStatus('All words found. Great job.');
      stopTimer();
    }
  }

  function markWordFound(word) {
    if (foundWords.has(word)) {
      return;
    }

    foundWords.add(word);

    const coords = wordCoords.get(word) || [];
    coords.forEach((key) => {
      const [rowText, colText] = key.split(':');
      const row = Number(rowText);
      const col = Number(colText);
      const cell = getCell(row, col);
      if (cell) {
        cell.el.classList.add('is-found');
      }
    });

    const listItem = listEl.querySelector(`[data-word="${word}"]`);
    if (listItem) {
      listItem.classList.add('is-found');
    }

    setStatus(`Found: ${word}`);
    updateProgress();
  }

  function normalizeStep(delta) {
    if (delta === 0) {
      return 0;
    }
    return delta > 0 ? 1 : -1;
  }

  function buildLine(startRow, startCol, endRow, endCol) {
    const rowDelta = endRow - startRow;
    const colDelta = endCol - startCol;

    const rowStep = normalizeStep(rowDelta);
    const colStep = normalizeStep(colDelta);

    const isHorizontal = rowStep === 0 && colStep !== 0;
    const isVertical = colStep === 0 && rowStep !== 0;
    const isDiagonal = Math.abs(rowDelta) === Math.abs(colDelta) && rowStep !== 0;

    if (!(isHorizontal || isVertical || isDiagonal)) {
      return [];
    }

    const length = Math.max(Math.abs(rowDelta), Math.abs(colDelta)) + 1;
    const result = [];

    for (let i = 0; i < length; i += 1) {
      const row = startRow + rowStep * i;
      const col = startCol + colStep * i;
      if (!inBounds(row, col)) {
        return [];
      }
      result.push({ row, col });
    }

    return result;
  }

  function findMatchedWord(path) {
    if (!path.length) {
      return null;
    }

    const candidate = path.map(({ row, col }) => board[row][col]).join('');
    const reverse = candidate.split('').reverse().join('');

    return words.find(({ word }) => word === candidate || word === reverse) || null;
  }

  function tryResolveTrace() {
    const matched = findMatchedWord(trace);
    if (!matched) {
      if (trace.length > 1) {
        setStatus('No match on that line. Try another direction.');
      }
      return;
    }

    markWordFound(matched.word);
  }

  function setTraceToLine(start, end) {
    trace = buildLine(start.row, start.col, end.row, end.col);
    renderTrace();
  }

  function onCellPress(row, col) {
    startTimerIfNeeded();
    dragStart = { row, col };
    dragMoved = false;
    trace = [{ row, col }];
    renderTrace();
  }

  function onCellHover(row, col) {
    if (!isMouseDown || !dragStart) {
      return;
    }
    if (dragStart.row !== row || dragStart.col !== col) {
      dragMoved = true;
    }
    setTraceToLine(dragStart, { row, col });
  }

  function onCellRelease(row, col) {
    if (!dragStart || !dragMoved) {
      return;
    }

    setTraceToLine(dragStart, { row, col });
    tryResolveTrace();
    suppressClick = true;
    clickAnchor = null;
    dragStart = null;
    dragMoved = false;
  }

  function buildGrid() {
    gridEl.innerHTML = '';
    gridEl.style.setProperty('--wordsearch-size', String(size));

    for (let row = 0; row < size; row += 1) {
      for (let col = 0; col < size; col += 1) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'wordsearch-cell';
        button.textContent = board[row][col];
        button.setAttribute('aria-label', `Row ${row + 1} column ${col + 1} ${board[row][col]}`);

        button.addEventListener('mousedown', (event) => {
          event.preventDefault();
          isMouseDown = true;
          onCellPress(row, col);
        });

        button.addEventListener('mouseenter', () => {
          onCellHover(row, col);
        });

        button.addEventListener('mouseup', () => {
          isMouseDown = false;
          onCellRelease(row, col);
          dragStart = null;
        });

        button.addEventListener('click', () => {
          if (suppressClick) {
            suppressClick = false;
            return;
          }

          startTimerIfNeeded();
          if (!clickAnchor) {
            clickAnchor = { row, col };
            trace = [{ row, col }];
            renderTrace();
            setStatus('Start selected. Choose the ending cell.');
            return;
          }

          setTraceToLine(clickAnchor, { row, col });
          tryResolveTrace();
          clickAnchor = null;
        });

        gridEl.appendChild(button);
        cells.push({ row, col, el: button });
      }
    }
  }

  function resetGame() {
    foundWords.clear();
    trace = [];
    dragStart = null;
    dragMoved = false;
    suppressClick = false;
    clickAnchor = null;
    clearTraceVisuals();

    cells.forEach(({ el }) => {
      el.classList.remove('is-found');
    });

    listEl.querySelectorAll('.wordsearch-word').forEach((item) => {
      item.classList.remove('is-found');
    });

    stopTimer();
    startedAt = null;
    timerEl.textContent = '00:00';

    setStatus('Ready. Select two cells to find a word.');
    updateProgress();
  }

  clearButton.addEventListener('click', () => {
    trace = [];
    dragStart = null;
    dragMoved = false;
    clickAnchor = null;
    clearTraceVisuals();
    setStatus('Trace cleared. Select a new line.');
  });

  resetButton.addEventListener('click', () => {
    resetGame();
  });

  revealButton.addEventListener('click', () => {
    startTimerIfNeeded();
    words.forEach(({ word }) => markWordFound(word));
    setStatus('All words revealed.');
  });

  document.addEventListener('mouseup', () => {
    isMouseDown = false;
  });

  placeWords();
  buildGrid();
  buildList();
  updateProgress();
})();
