(() => {
  const boardEl = document.getElementById('chess-board');
  const clueEl = document.getElementById('chess-clue');
  const statusEl = document.getElementById('chess-status');
  const progressEl = document.getElementById('chess-progress');
  const solvedEl = document.getElementById('chess-solved');
  const submitButton = document.getElementById('chess-submit');
  const clearButton = document.getElementById('chess-clear');
  const shuffleButton = document.getElementById('chess-shuffle');
  const skipButton = document.getElementById('chess-skip');

  if (!boardEl || !clueEl || !statusEl || !progressEl || !solvedEl || !submitButton || !clearButton || !shuffleButton || !skipButton) {
    return;
  }

  const files = ['a','b','c','d','e','f','g','h'];
  const pieceSymbols = {
    whiteKing: '♔',
    whiteQueen: '♕',
    whiteRook: '♖',
    whiteBishop: '♗',
    whiteKnight: '♘',
    whitePawn: '♙',
    blackKing: '♚',
    blackQueen: '♛',
    blackRook: '♜',
    blackBishop: '♝',
    blackKnight: '♞',
    blackPawn: '♟'
  };

  const puzzles = [
    {
      title: 'Mate in one',
      clue: 'White to move. Find the winning queen move.',
      pieces: [
        { square: 'g1', piece: 'whiteKing' },
        { square: 'h5', piece: 'whiteQueen' },
        { square: 'a1', piece: 'whiteRook' },
        { square: 'c4', piece: 'whiteBishop' },
        { square: 'g8', piece: 'blackKing' },
        { square: 'h7', piece: 'blackPawn' }
      ],
      solution: { from: 'h5', to: 'h7' }
    },
    {
      title: 'Fork tactic',
      clue: 'White to move. A knight fork wins the queen.',
      pieces: [
        { square: 'e1', piece: 'whiteKing' },
        { square: 'f7', piece: 'whiteKnight' },
        { square: 'd4', piece: 'whiteQueen' },
        { square: 'g8', piece: 'blackKing' },
        { square: 'e8', piece: 'blackQueen' },
        { square: 'h6', piece: 'blackPawn' }
      ],
      solution: { from: 'f7', to: 'e5' }
    },
    {
      title: 'Back rank',
      clue: 'White to move. Use the rook to finish the line.',
      pieces: [
        { square: 'g1', piece: 'whiteKing' },
        { square: 'd1', piece: 'whiteRook' },
        { square: 'e2', piece: 'whiteQueen' },
        { square: 'g8', piece: 'blackKing' },
        { square: 'g7', piece: 'blackPawn' },
        { square: 'h7', piece: 'blackPawn' }
      ],
      solution: { from: 'd1', to: 'd8' }
    },
    {
      title: 'Sacrifice',
      clue: 'White to move. Open the king with a bishop.',
      pieces: [
        { square: 'g1', piece: 'whiteKing' },
        { square: 'c4', piece: 'whiteBishop' },
        { square: 'd1', piece: 'whiteQueen' },
        { square: 'g8', piece: 'blackKing' },
        { square: 'f7', piece: 'blackPawn' },
        { square: 'g7', piece: 'blackPawn' }
      ],
      solution: { from: 'c4', to: 'f7' }
    },
    {
      title: 'Pin win',
      clue: 'White to move. Win the queen with a rook pin.',
      pieces: [
        { square: 'g1', piece: 'whiteKing' },
        { square: 'e1', piece: 'whiteRook' },
        { square: 'h4', piece: 'whiteQueen' },
        { square: 'g8', piece: 'blackKing' },
        { square: 'e8', piece: 'blackQueen' },
        { square: 'f7', piece: 'blackPawn' }
      ],
      solution: { from: 'e1', to: 'e8' }
    },
    {
      title: 'Clean finish',
      clue: 'White to move. Push the queen for checkmate.',
      pieces: [
        { square: 'f1', piece: 'whiteKing' },
        { square: 'g6', piece: 'whiteQueen' },
        { square: 'a1', piece: 'whiteRook' },
        { square: 'g8', piece: 'blackKing' },
        { square: 'h7', piece: 'blackPawn' },
        { square: 'g7', piece: 'blackPawn' }
      ],
      solution: { from: 'g6', to: 'g8' }
    }
  ];

  let puzzleIndex = 0;
  let solvedCount = 0;
  let solvedPuzzles = [];
  let selectedSquare = null;
  let activePieces = [];
  let squareButtons = new Map();

  function setStatus(message) {
    statusEl.textContent = message;
  }

  function updateProgress() {
    progressEl.textContent = `${solvedCount}/${puzzles.length} solved`;
  }

  function updateSolvedList() {
    solvedEl.innerHTML = '';

    if (!solvedPuzzles.length) {
      const empty = document.createElement('li');
      empty.className = 'chess-solved-empty';
      empty.textContent = 'No puzzles solved yet.';
      solvedEl.appendChild(empty);
      return;
    }

    solvedPuzzles.forEach((item, index) => {
      const li = document.createElement('li');
      li.className = 'chess-solved-item';
      li.textContent = `${index + 1}. ${item}`;
      solvedEl.appendChild(li);
    });
  }

  function getPuzzle() {
    return puzzles[puzzleIndex % puzzles.length];
  }

  function squareToCoords(square) {
    return {
      file: files.indexOf(square[0]),
      rank: Number(square[1]) - 1
    };
  }

  function coordsToSquare(file, rank) {
    return `${files[file]}${rank + 1}`;
  }

  function pieceAt(square) {
    return activePieces.find((piece) => piece.square === square) || null;
  }

  function isWhitePiece(piece) {
    return piece && piece.piece.startsWith('white');
  }

  function buildBoard() {
    boardEl.innerHTML = '';
    squareButtons = new Map();

    for (let rank = 7; rank >= 0; rank -= 1) {
      for (let file = 0; file < 8; file += 1) {
        const square = coordsToSquare(file, rank);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `chess-square ${(file + rank) % 2 === 0 ? 'is-light' : 'is-dark'}`;
        button.dataset.square = square;
        button.setAttribute('aria-label', square);
        button.addEventListener('click', () => handleSquareClick(square));

        const piece = pieceAt(square);
        if (piece) {
          const span = document.createElement('span');
          span.className = `chess-piece ${piece.piece.startsWith('white') ? 'is-white' : 'is-black'}`;
          span.textContent = pieceSymbols[piece.piece];
          button.appendChild(span);
        }

        if (file === 0) {
          const label = document.createElement('span');
          label.className = 'chess-rank-label';
          label.textContent = String(rank + 1);
          button.appendChild(label);
        }

        if (rank === 0) {
          const fileLabel = document.createElement('span');
          fileLabel.className = 'chess-file-label';
          fileLabel.textContent = files[file];
          button.appendChild(fileLabel);
        }

        boardEl.appendChild(button);
        squareButtons.set(square, button);
      }
    }
    syncSelectionStyles();
  }

  function syncSelectionStyles() {
    squareButtons.forEach((button, square) => {
      button.classList.toggle('is-selected', square === selectedSquare);
      button.classList.toggle('is-target', square === getPuzzle().solution.to && selectedSquare !== null);
    });
  }

  function loadPuzzle() {
    const puzzle = getPuzzle();
    clueEl.textContent = `${puzzle.title}: ${puzzle.clue}`;
    activePieces = puzzle.pieces.map((piece) => ({ ...piece }));
    selectedSquare = null;
    buildBoard();
    setStatus('Ready. Select a white piece, then choose a destination square.');
  }

  function clearSelection() {
    selectedSquare = null;
    syncSelectionStyles();
    setStatus('Selection cleared.');
  }

  function applyMove(fromSquare, toSquare) {
    const movingPiece = pieceAt(fromSquare);
    if (!movingPiece || !isWhitePiece(movingPiece)) {
      setStatus('Select a white piece to move.');
      return;
    }

    const puzzle = getPuzzle();
    if (fromSquare === puzzle.solution.from && toSquare === puzzle.solution.to) {
      movingPiece.square = toSquare;
      const capturedIndex = activePieces.findIndex((piece) => piece.square === toSquare && piece !== movingPiece);
      if (capturedIndex !== -1) {
        activePieces.splice(capturedIndex, 1);
      }
      buildBoard();
      solvedCount += 1;
      solvedPuzzles.push(`${puzzle.title} - ${puzzle.solution.from} to ${puzzle.solution.to}`);
      updateProgress();
      updateSolvedList();
      setStatus(`Solved: ${puzzle.title}.`);
      puzzleIndex = (puzzleIndex + 1) % puzzles.length;
      window.setTimeout(() => {
        loadPuzzle();
      }, 400);
      return;
    }

    setStatus('That move does not solve the puzzle.');
    selectedSquare = null;
    syncSelectionStyles();
  }

  function handleSquareClick(square) {
    const piece = pieceAt(square);

    if (selectedSquare === null) {
      if (!piece || !isWhitePiece(piece)) {
        setStatus('Pick a white piece first.');
        return;
      }

      selectedSquare = square;
      syncSelectionStyles();
      setStatus(`Selected ${square}. Choose the target square.`);
      return;
    }

    if (selectedSquare === square) {
      clearSelection();
      return;
    }

    applyMove(selectedSquare, square);
  }

  function submitMove() {
    const puzzle = getPuzzle();

    if (!selectedSquare) {
      setStatus('Select a piece first.');
      return;
    }

    applyMove(selectedSquare, puzzle.solution.to);
  }

  function skipPuzzle() {
    puzzleIndex = (puzzleIndex + 1) % puzzles.length;
    loadPuzzle();
    setStatus('Skipped to the next puzzle.');
  }

  function advancePuzzle() {
    puzzleIndex = (puzzleIndex + 1) % puzzles.length;
    loadPuzzle();
    setStatus('Loaded a fresh puzzle.');
  }

  submitButton.addEventListener('click', submitMove);
  clearButton.addEventListener('click', clearSelection);
  shuffleButton.addEventListener('click', advancePuzzle);
  skipButton.addEventListener('click', skipPuzzle);

  updateProgress();
  updateSolvedList();
  loadPuzzle();
})();