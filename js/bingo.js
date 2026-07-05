(() => {
  const gridEl = document.getElementById('bingo-grid');
  const statusEl = document.getElementById('bingo-status');
  const timerEl = document.getElementById('bingo-timer');
  const currentCallEl = document.getElementById('bingo-current-call');
  const calledCountEl = document.getElementById('bingo-called-count');
  const historyEl = document.getElementById('bingo-history');
  const callButton = document.getElementById('bingo-call');
  const resetButton = document.getElementById('bingo-reset');

  if (!gridEl || !statusEl || !timerEl || !currentCallEl || !calledCountEl || !historyEl || !callButton || !resetButton) {
    return;
  }

  const columns = [
    { label: 'B', min: 1, max: 15 },
    { label: 'I', min: 16, max: 30 },
    { label: 'N', min: 31, max: 45 },
    { label: 'G', min: 46, max: 60 },
    { label: 'O', min: 61, max: 75 }
  ];

  const size = 5;
  const freeSpace = { row: 2, col: 2 };
  const historyLimit = 12;

  let board = [];
  let callDeck = [];
  let currentCall = null;
  let callIndex = 0;
  let startedAt = null;
  let timerId = null;
  let gameComplete = false;

  const cells = [];
  const calledNumbers = new Set();
  const winningKeys = new Set();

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

  function range(min, max) {
    const values = [];
    for (let value = min; value <= max; value += 1) {
      values.push(value);
    }
    return values;
  }

  function coordKey(row, col) {
    return `${row}:${col}`;
  }

  function formatCall(number) {
    const column = columns.find((item) => number >= item.min && number <= item.max);
    return column ? `${column.label}-${number}` : String(number);
  }

  function startTimerIfNeeded() {
    if (startedAt !== null) {
      return;
    }

    startedAt = Date.now();
    timerId = window.setInterval(() => {
      const elapsedSeconds = Math.floor((Date.now() - startedAt) / 1000);
      const minutes = String(Math.floor(elapsedSeconds / 60)).padStart(2, '0');
      const seconds = String(elapsedSeconds % 60).padStart(2, '0');
      timerEl.textContent = `${minutes}:${seconds}`;
    }, 250);
  }

  function stopTimer() {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  }

  function createBoard() {
    const nextBoard = Array.from({ length: size }, () => Array(size).fill(null));

    columns.forEach((column, colIndex) => {
      const numbers = shuffle(range(column.min, column.max));
      for (let row = 0; row < size; row += 1) {
        nextBoard[row][colIndex] = {
          number: numbers[row],
          label: column.label,
          row,
          col: colIndex,
          marked: false,
          called: false,
          free: false
        };
      }
    });

    nextBoard[freeSpace.row][freeSpace.col] = {
      number: null,
      label: 'FREE',
      row: freeSpace.row,
      col: freeSpace.col,
      marked: true,
      called: true,
      free: true
    };

    return nextBoard;
  }

  function createCallDeck() {
    return shuffle(range(1, 75));
  }

  function clearWinningHighlights() {
    cells.forEach((cell) => {
      cell.el.classList.remove('is-bingo-line');
    });
    winningKeys.clear();
  }

  function updateCalledSummary() {
    calledCountEl.textContent = `${calledNumbers.size}/75 called`;
  }

  function updateHistory() {
    historyEl.innerHTML = '';

    const recentCalls = [];
    for (let index = Math.max(0, callIndex - historyLimit); index < callIndex; index += 1) {
      recentCalls.push(callDeck[index]);
    }

    recentCalls.reverse().forEach((number) => {
      const item = document.createElement('li');
      item.className = 'bingo-history-item';
      item.textContent = formatCall(number);
      historyEl.appendChild(item);
    });

    if (!recentCalls.length) {
      const item = document.createElement('li');
      item.className = 'bingo-history-empty';
      item.textContent = 'No numbers called yet.';
      historyEl.appendChild(item);
    }
  }

  function updateBoardState() {
    cells.forEach((cell) => {
      const data = board[cell.row][cell.col];
      const isCalled = data.free || calledNumbers.has(data.number);

      cell.el.classList.toggle('is-marked', data.marked);
      cell.el.classList.toggle('is-called', isCalled);
      cell.el.classList.toggle('is-current', data.number === currentCall);
      cell.el.classList.toggle('is-free', data.free);
      cell.el.classList.toggle('is-bingo-line', winningKeys.has(coordKey(cell.row, cell.col)));
    });
  }

  function updateCurrentCall() {
    currentCallEl.textContent = currentCall === null ? '—' : formatCall(currentCall);
  }

  function getWinningLines() {
    const lines = [];

    for (let row = 0; row < size; row += 1) {
      const line = [];
      for (let col = 0; col < size; col += 1) {
        line.push(board[row][col]);
      }
      if (line.every((cell) => cell.marked)) {
        lines.push(line);
      }
    }

    for (let col = 0; col < size; col += 1) {
      const line = [];
      for (let row = 0; row < size; row += 1) {
        line.push(board[row][col]);
      }
      if (line.every((cell) => cell.marked)) {
        lines.push(line);
      }
    }

    const diagonalDown = [];
    const diagonalUp = [];
    for (let index = 0; index < size; index += 1) {
      diagonalDown.push(board[index][index]);
      diagonalUp.push(board[index][size - 1 - index]);
    }

    if (diagonalDown.every((cell) => cell.marked)) {
      lines.push(diagonalDown);
    }

    if (diagonalUp.every((cell) => cell.marked)) {
      lines.push(diagonalUp);
    }

    return lines;
  }

  function evaluateBingo() {
    const lines = getWinningLines();

    clearWinningHighlights();
    lines.forEach((line) => {
      line.forEach((cell) => {
        winningKeys.add(coordKey(cell.row, cell.col));
      });
    });

    updateBoardState();

    if (lines.length > 0) {
      if (!gameComplete) {
        gameComplete = true;
        stopTimer();
      }
      setStatus(`Bingo! You completed ${lines.length} line${lines.length === 1 ? '' : 's'}.`);
      return;
    }

    if (calledNumbers.size === 0) {
      setStatus('Ready. Call a number to begin.');
      return;
    }

    setStatus(`Marked ${calledNumbers.size} called number${calledNumbers.size === 1 ? '' : 's'}.`);
  }

  function renderBoard() {
    gridEl.innerHTML = '';
    gridEl.style.setProperty('--bingo-size', String(size));
    cells.length = 0;

    for (let row = 0; row < size; row += 1) {
      for (let col = 0; col < size; col += 1) {
        const data = board[row][col];
        const button = document.createElement('button');
        button.className = 'bingo-cell';
        button.type = 'button';
        button.dataset.row = String(row);
        button.dataset.col = String(col);
        button.setAttribute('role', 'gridcell');
        button.setAttribute('aria-label', data.free ? 'Free space' : `${data.label} ${data.number}`);

        if (data.free) {
          button.innerHTML = '<span class="bingo-cell-letter">FREE</span><strong class="bingo-cell-number">SPACE</strong>';
          button.disabled = true;
        } else {
          button.innerHTML = `<span class="bingo-cell-letter">${data.label}</span><strong class="bingo-cell-number">${data.number}</strong>`;
          button.addEventListener('click', () => {
            startTimerIfNeeded();

            if (!calledNumbers.has(data.number)) {
              setStatus(`${formatCall(data.number)} has not been called yet.`);
              return;
            }

            data.marked = !data.marked;
            updateBoardState();
            evaluateBingo();

            if (!gameComplete) {
              setStatus(`${data.marked ? 'Marked' : 'Unmarked'} ${formatCall(data.number)}.`);
            }
          });
        }

        gridEl.appendChild(button);
        cells.push({ row, col, el: button });
      }
    }

    updateBoardState();
  }

  function callNextNumber() {
    if (callIndex >= callDeck.length) {
      setStatus('All 75 numbers have been called.');
      return;
    }

    startTimerIfNeeded();

    currentCall = callDeck[callIndex];
    callIndex += 1;
    calledNumbers.add(currentCall);

    updateCurrentCall();
    updateCalledSummary();
    updateHistory();
    updateBoardState();
    setStatus(`Called ${formatCall(currentCall)}. Mark it if it is on your card.`);
  }

  function resetGame() {
    board = createBoard();
    callDeck = createCallDeck();
    currentCall = null;
    callIndex = 0;
    startedAt = null;
    gameComplete = false;
    calledNumbers.clear();
    winningKeys.clear();

    stopTimer();
    timerEl.textContent = '00:00';
    currentCallEl.textContent = '—';
    calledCountEl.textContent = '0/75 called';
    historyEl.innerHTML = '';

    renderBoard();
    setStatus('Ready. Call a number to begin.');
    updateHistory();
  }

  callButton.addEventListener('click', callNextNumber);
  resetButton.addEventListener('click', resetGame);

  resetGame();
})();