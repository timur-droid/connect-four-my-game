import React, { useState, useEffect } from 'react';

const ROWS = 6;
const COLS = 7;

// Логика оценки доски для ИИ
const checkLine = (a, b, c, d, player) => {
  let count = 0;
  if (a === player) count++;
  if (b === player) count++;
  if (c === player) count++;
  if (d === player) count++;
  return count;
};

const evaluateWindow = (window, player) => {
  let score = 0;
  const opponent = player === 1 ? 2 : 1;

  const playerCount = window.filter(cell => cell === player).length;
  const openCount = window.filter(cell => cell === 0).length;
  const oppCount = window.filter(cell => cell === opponent).length;

  if (playerCount === 4) score += 100;
  else if (playerCount === 3 && openCount === 1) score += 5;
  else if (playerCount === 2 && openCount === 2) score += 2;

  if (oppCount === 3 && openCount === 1) score -= 4;

  return score;
};

const scoreBoard = (board, player) => {
  let score = 0;

  // Оценка центрального столбца
  const centerCol = board.map(row => row[Math.floor(COLS / 2)]);
  const centerCount = centerCol.filter(cell => cell === player).length;
  score += centerCount * 3;

  // Горизонтали
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS - 3; c++) {
      const window = [board[r][c], board[r][c+1], board[r][c+2], board[r][c+3]];
      score += evaluateWindow(window, player);
    }
  }
  // Вертикали
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS - 3; r++) {
      const window = [board[r][c], board[r+1][c], board[r+2][c], board[r+3][c]];
      score += evaluateWindow(window, player);
    }
  }
  // Диагонали /
  for (let r = 3; r < ROWS; r++) {
    for (let c = 0; c < COLS - 3; c++) {
      const window = [board[r][c], board[r-1][c+1], board[r-2][c+2], board[r-3][c+3]];
      score += evaluateWindow(window, player);
    }
  }
  // Диагонали \
  for (let r = 0; r < ROWS - 3; r++) {
    for (let c = 0; c < COLS - 3; c++) {
      const window = [board[r][c], board[r+1][c+1], board[r+2][c+2], board[r+3][c+3]];
      score += evaluateWindow(window, player);
    }
  }
  return score;
};

const getValidMoves = (board) => {
  const moves = [];
  for (let c = 0; c < COLS; c++) {
    if (board[0][c] === 0) moves.push(c);
  }
  return moves;
};

const getNextOpenRow = (board, col) => {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r][col] === 0) return r;
  }
  return -1;
};

const minimax = (board, depth, alpha, beta, maximizingPlayer) => {
  const validMoves = getValidMoves(board);
  const isTerminal = validMoves.length === 0 || depth === 0;

  if (isTerminal) {
    return { score: scoreBoard(board, 2), column: validMoves[0] || -1 };
  }

  if (maximizingPlayer) {
    let value = -Infinity;
    let column = validMoves[0];
    for (let col of validMoves) {
      const row = getNextOpenRow(board, col);
      const boardCopy = board.map(r => [...r]);
      boardCopy[row][col] = 2;
      const newScore = minimax(boardCopy, depth - 1, alpha, beta, false).score;
      if (newScore > value) {
        value = newScore;
        column = col;
      }
      alpha = Math.max(alpha, value);
      if (alpha >= beta) break;
    }
    return { score: value, column };
  } else {
    let value = Infinity;
    let column = validMoves[0];
    for (let col of validMoves) {
      const row = getNextOpenRow(board, col);
      const boardCopy = board.map(r => [...r]);
      boardCopy[row][col] = 1;
      const newScore = minimax(boardCopy, depth - 1, alpha, beta, true).score;
      if (newScore < value) {
        value = newScore;
        column = col;
      }
      beta = Math.min(beta, value);
      if (alpha >= beta) break;
    }
    return { score: value, column };
  }
};

export default function App() {
  const [board, setBoard] = useState(Array(ROWS).fill(null).map(() => Array(COLS).fill(0)));
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [difficulty, setDifficulty] = useState('Medium'); 
  const [winner, setWinner] = useState(null); 
  const [winningCells, setWinningCells] = useState([]);
  const [hint, setHint] = useState(null);
  const [darkMode, setDarkMode] = useState(false);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    const savedHistory = localStorage.getItem('c4_history');
    if (savedHistory) setHistory(JSON.parse(savedHistory));
  }, []);

  useEffect(() => {
    if (!isPlayerTurn && !winner) {
      const timer = setTimeout(() => {
        makeAIMove();
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [isPlayerTurn, winner]);

  const checkWinCondition = (grid) => {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS - 3; c++) {
        if (grid[r][c] !== 0 && grid[r][c] === grid[r][c+1] && grid[r][c] === grid[r][c+2] && grid[r][c] === grid[r][c+3]) {
          return { winner: grid[r][c], cells: [[r,c], [r,c+1], [r,c+2], [r,c+3]] };
        }
      }
    }
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r < ROWS - 3; r++) {
        if (grid[r][c] !== 0 && grid[r][c] === grid[r+1][c] && grid[r][c] === grid[r+2][c] && grid[r][c] === grid[r+3][c]) {
          return { winner: grid[r][c], cells: [[r,c], [r+1,c], [r+2,c], [r+3,c]] };
        }
      }
    }
    for (let r = 3; r < ROWS; r++) {
      for (let c = 0; c < COLS - 3; c++) {
        if (grid[r][c] !== 0 && grid[r][c] === grid[r-1][c+1] && grid[r][c] === grid[r-2][c+2] && grid[r][c] === grid[r-3][c+3]) {
          return { winner: grid[r][c], cells: [[r,c], [r-1,c+1], [r-2,c+2], [r-3,c+3]] };
        }
      }
    }
    for (let r = 0; r < ROWS - 3; r++) {
      for (let c = 0; c < COLS - 3; c++) {
        if (grid[r][c] !== 0 && grid[r][c] === grid[r+1][c+1] && grid[r][c] === grid[r+2][c+2] && grid[r][c] === grid[r+3][c+3]) {
          return { winner: grid[r][c], cells: [[r,c], [r+1,c+1], [r+2,c+2], [r+3,c+3]] };
        }
      }
    }
    if (getValidMoves(grid).length === 0) return { winner: 'Draw', cells: [] };
    return null;
  };

  const handleGameEnd = (gameWinner, winCells) => {
    setWinner(gameWinner);
    if (winCells) setWinningCells(winCells);

    const newMatch = {
      id: Date.now(),
      date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      difficulty,
      result: gameWinner === 1 ? 'Победа' : gameWinner === 2 ? 'Поражение' : 'Ничья'
    };

    const updatedHistory = [newMatch, ...history.slice(0, 4)];
    setHistory(updatedHistory);
    localStorage.setItem('c4_history', JSON.stringify(updatedHistory));
  };

  const makeAIMove = () => {
    const validMoves = getValidMoves(board);
    if (validMoves.length === 0) return;

    let chosenCol;

    if (difficulty === 'Easy') {
      chosenCol = validMoves[Math.floor(Math.random() * validMoves.length)];
    } else if (difficulty === 'Medium') {
      let blockCol = null;
      let winCol = null;
      for (let col of validMoves) {
        const row = getNextOpenRow(board, col);
        const testBoardWin = board.map(r => [...r]);
        testBoardWin[row][col] = 2;
        if (checkWinCondition(testBoardWin)?.winner === 2) winCol = col;

        const testBoardBlock = board.map(r => [...r]);
        testBoardBlock[row][col] = 1;
        if (checkWinCondition(testBoardBlock)?.winner === 1) blockCol = col;
      }
      chosenCol = winCol !== null ? winCol : (blockCol !== null ? blockCol : validMoves[Math.floor(Math.random() * validMoves.length)]);
    } else {
      const { column } = minimax(board, 4, -Infinity, Infinity, true);
      chosenCol = column !== -1 ? column : validMoves[0];
    }

    const row = getNextOpenRow(board, chosenCol);
    const newBoard = board.map(r => [...r]);
    newBoard[row][chosenCol] = 2;
    setBoard(newBoard);
    setHint(null);

    const winStatus = checkWinCondition(newBoard);
    if (winStatus) {
      handleGameEnd(winStatus.winner, winStatus.cells);
    } else {
      setIsPlayerTurn(true);
    }
  };

  const dropPiece = (colIndex) => {
    if (!isPlayerTurn || winner) return;

    const row = getNextOpenRow(board, colIndex);
    if (row === -1) return;

    const newBoard = board.map(r => [...r]);
    newBoard[row][colIndex] = 1;
    setBoard(newBoard);
    setHint(null);

    const winStatus = checkWinCondition(newBoard);
    if (winStatus) {
      handleGameEnd(winStatus.winner, winStatus.cells);
    } else {
      setIsPlayerTurn(false);
    }
  };

  const getHint = () => {
    if (!isPlayerTurn || winner) return;
    let bestScore = Infinity;
    let bestCol = getValidMoves(board)[0];
    
    for (let col of getValidMoves(board)) {
      const row = getNextOpenRow(board, col);
      const boardCopy = board.map(r => [...r]);
      boardCopy[row][col] = 1;
      const score = minimax(boardCopy, 3, -Infinity, Infinity, true).score;
      if (score < bestScore) {
        bestScore = score;
        bestCol = col;
      }
    }
    setHint(bestCol);
  };

  const resetGame = () => {
    setBoard(Array(ROWS).fill(null).map(() => Array(COLS).fill(0)));
    setIsPlayerTurn(true);
    setWinner(null);
    setWinningCells([]);
    setHint(null);
  };

  const isCellWinning = (r, c) => {
    return winningCells.some(([winR, winC]) => winR === r && winC === c);
  };

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${darkMode ? 'bg-black text-white' : 'bg-white text-black'}`}>
      
      <header className="max-w-4xl mx-auto flex justify-between items-center p-4 border-b border-gray-200 dark:border-neutral-800">
        <h1 className="text-xl font-black tracking-tight uppercase">Connect.Pro</h1>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setDarkMode(!darkMode)} 
            className="p-2 text-xs uppercase tracking-widest border border-gray-300 dark:border-neutral-700 rounded-sm hover:bg-gray-100 dark:hover:bg-neutral-900"
          >
            {darkMode ? 'Светлая' : 'Темная'} тема
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 grid grid-cols-1 md:grid-cols-3 gap-8 mt-6">
        
        <div className="flex flex-col gap-6">
          <div className="p-4 border border-gray-200 dark:border-neutral-800 rounded-sm">
            <h2 className="text-xs uppercase tracking-widest text-gray-400 mb-3 font-semibold">Сложность ИИ</h2>
            <div className="grid grid-cols-3 gap-2">
              {['Easy', 'Medium', 'Hard'].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setDifficulty(lvl)}
                  className={`py-2 text-xs font-bold uppercase tracking-wider border transition-all ${
                    difficulty === lvl 
                      ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black' 
                      : 'border-gray-200 dark:border-neutral-800 hover:bg-gray-50 dark:hover:bg-neutral-900'
                  }`}
                >
                  {lvl === 'Easy' ? 'Легко' : lvl === 'Medium' ? 'Средне' : 'Хард'}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 border border-gray-200 dark:border-neutral-800 rounded-sm flex-1">
            <h2 className="text-xs uppercase tracking-widest text-gray-400 mb-3 font-semibold">История матчей</h2>
            <div className="flex flex-col gap-2">
              {history.length === 0 ? (
                <p className="text-xs text-gray-400 italic">Сыграйте первую партию</p>
              ) : (
                history.map((match) => (
                  <div key={match.id} className="flex justify-between items-center text-xs p-2 bg-gray-50 dark:bg-neutral-900 border border-gray-100 dark:border-neutral-800">
                    <span>{match.date} ({match.difficulty})</span>
                    <span className={`font-bold ${match.result === 'Победа' ? 'text-green-600' : match.result === 'Поражение' ? 'text-red-500' : 'text-yellow-600'}`}>
                      {match.result}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="md:col-span-2 flex flex-col items-center">
          <div className="w-full flex justify-between items-center mb-4 px-2">
            <div className="text-sm font-bold uppercase tracking-wider">
              {winner ? (
                <span className="text-lg text-[#FFD700] font-black">
                  {winner === 1 ? 'Вы победили!' : winner === 2 ? 'ИИ победил' : 'Ничья'}
                </span>
              ) : (
                <span>{isPlayerTurn ? 'Ваш ход (Черные)' : 'Думает ИИ (Золото)...'}</span>
              )}
            </div>
            
            {!winner && (
              <button 
                onClick={getHint}
                className="px-3 py-1 text-xs uppercase tracking-wider border border-[#FFD700] text-[#FFD700] font-bold hover:bg-[#FFD700] hover:text-black transition-colors"
              >
                Подсказка
              </button>
            )}
          </div>

          <div className="w-full bg-transparent p-2 border border-gray-200 dark:border-neutral-800 rounded-sm shadow-xl max-w-lg">
            <div className="grid grid-cols-7 gap-2">
              {board[0].map((_, colIndex) => (
                <div 
                  key={`col-${colIndex}`} 
                  className="flex flex-col gap-2 cursor-pointer group relative" 
                  onClick={() => dropPiece(colIndex)}
                >
                  {hint === colIndex && (
                    <div className="absolute inset-0 bg-[#FFD700]/10 border-x border-[#FFD700] border-dashed pointer-events-none z-10 animate-pulse"></div>
                  )}

                  <div className="h-2 w-full bg-transparent group-hover:bg-gray-200 dark:group-hover:bg-neutral-800 transition-colors duration-200 rounded-sm mb-1"></div>
                  
                  {board.map((row, rowIndex) => {
                    const cellValue = board[rowIndex][colIndex];
                    const isWinning = isCellWinning(rowIndex, colIndex);
                    
                    return (
                      <div 
                        key={`cell-${rowIndex}-${colIndex}`} 
                        className={`
                          aspect-square rounded-full flex items-center justify-center border transition-all duration-300
                          ${cellValue === 0 ? 'border-gray-200 dark:border-neutral-800 bg-gray-50 dark:bg-neutral-900' : ''}
                          ${cellValue === 1 ? 'bg-black dark:bg-white border-black dark:border-white shadow-md' : ''}
                          ${cellValue === 2 ? 'bg-[#FFD700] border-[#FFD700] shadow-md' : ''}
                          ${isWinning ? 'ring-4 ring-green-500 animate-bounce' : ''}
                        `}
                      >
                        {cellValue !== 0 && (
                          <div className="w-2/3 h-2/3 rounded-full border border-white/20"></div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <button 
            onClick={resetGame}
            className="mt-6 w-full max-w-lg py-3 bg-black text-white dark:bg-white dark:text-black font-bold uppercase tracking-widest text-xs hover:bg-[#FFD700] dark:hover:bg-[#FFD700] hover:text-black transition-colors"
          >
            Сбросить партию
          </button>
        </div>
      </main>
    </div>
  );
}