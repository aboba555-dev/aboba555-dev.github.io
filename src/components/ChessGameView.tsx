import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Bot, Flag, Handshake, RotateCcw, User } from 'lucide-react';
import {
  applyChessMove,
  chessBoardHash,
  chessOpp,
  chooseChessBotMove,
  createInitialChessState,
  findKing,
  getLegalChessMoves,
  isInCheck,
  type ChessColor,
  type ChessCoord,
  type ChessMove,
  type ChessPieceType,
  type ChessState,
} from '../engine/chess';
import { ChessPieceSvg } from './ChessPieceSvg';
import type { BoardTheme } from '../data/themes';
import type { Language } from '../data/i18n';
import { playMoveSound } from '../utils/sound';

interface ChessGameViewProps {
  lang: Language;
  activeTheme: BoardTheme;
  showCoordinates: boolean;
  showMoveHints: boolean;
  highlightLastMove: boolean;
  soundEnabled: boolean;
  flipped: boolean;
  onOpenSettings: () => void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export function ChessGameView({
  lang,
  activeTheme,
  showCoordinates,
  showMoveHints,
  highlightLastMove,
  soundEnabled,
  flipped,
  onOpenSettings,
}: ChessGameViewProps) {
  const [state, setState] = useState<ChessState>(() => createInitialChessState());
  const [mode, setMode] = useState<'bot' | 'local'>('bot');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [humanSide, setHumanSide] = useState<ChessColor>('white');
  const [selected, setSelected] = useState<ChessCoord | null>(null);
  const [lastMove, setLastMove] = useState<ChessMove | null>(null);
  const [history, setHistory] = useState<ChessMove[]>([]);
  const [snapshots, setSnapshots] = useState<
    { state: ChessState; lastMove: ChessMove | null; history: ChessMove[] }[]
  >([]);
  const [posCounts, setPosCounts] = useState<Record<string, number>>(() => ({
    [chessBoardHash(createInitialChessState())]: 1,
  }));
  const [result, setResult] = useState<{ winner: ChessColor | 'draw'; reason: string } | null>(null);
  const [botThinking, setBotThinking] = useState(false);
  const [pendingPromo, setPendingPromo] = useState<ChessMove[] | null>(null);

  const movesEndRef = useRef<HTMLDivElement | null>(null);
  const isRu = lang === 'ru';

  useEffect(() => {
    movesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history.length]);

  const legalMoves = useMemo(() => {
    if (result) return [];
    return getLegalChessMoves(state);
  }, [state, result]);

  const inCheck = useMemo(() => isInCheck(state.board, state.turn), [state]);
  const kingCoord = useMemo(() => findKing(state.board, state.turn), [state]);

  const isBotTurn = mode === 'bot' && state.turn !== humanSide && !result;

  const commitMove = (move: ChessMove, curState: ChessState) => {
    const snap = { state: curState, lastMove, history };
    const nextState = applyChessMove(curState, move);
    const nextHistory = [...history, move];
    const hash = chessBoardHash(nextState);
    const nextCounts = { ...posCounts, [hash]: (posCounts[hash] || 0) + 1 };

    setSnapshots((prev) => [...prev, snap]);
    setState(nextState);
    setLastMove(move);
    setHistory(nextHistory);
    setPosCounts(nextCounts);
    setSelected(null);
    setPendingPromo(null);

    const nextLegal = getLegalChessMoves(nextState);
    const nextInCheck = isInCheck(nextState.board, nextState.turn);

    if (nextLegal.length === 0) {
      setResult(
        nextInCheck
          ? {
              winner: curState.turn,
              reason: isRu ? 'Мат' : 'Checkmate',
            }
          : {
              winner: 'draw',
              reason: isRu ? 'Пат' : 'Stalemate',
            }
      );
      playMoveSound('end', soundEnabled);
    } else if (nextCounts[hash] >= 3) {
      setResult({
        winner: 'draw',
        reason: isRu ? 'Троекратное повторение' : 'Threefold repetition',
      });
      playMoveSound('end', soundEnabled);
    } else if (move.captured) {
      playMoveSound('capture', soundEnabled);
    } else {
      playMoveSound('move', soundEnabled);
    }
  };

  useEffect(() => {
    if (!isBotTurn) return;
    setBotThinking(true);
    const timer = window.setTimeout(() => {
      const m = chooseChessBotMove(state, difficulty);
      setBotThinking(false);
      if (m) commitMove(m, state);
    }, 240);
    return () => {
      window.clearTimeout(timer);
      setBotThinking(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBotTurn, state, difficulty]);

  const startNewGame = (newMode = mode, newSide = humanSide) => {
    const init = createInitialChessState();
    setState(init);
    setMode(newMode);
    setHumanSide(newSide);
    setSelected(null);
    setLastMove(null);
    setHistory([]);
    setSnapshots([]);
    setPosCounts({ [chessBoardHash(init)]: 1 });
    setResult(null);
    setPendingPromo(null);
  };

  const handleUndo = () => {
    if (snapshots.length === 0 || botThinking) return;
    const stepsBack = mode === 'bot' && state.turn === humanSide && snapshots.length >= 2 ? 2 : 1;
    const idx = Math.max(0, snapshots.length - stepsBack);
    const snap = snapshots[idx];
    setState(snap.state);
    setLastMove(snap.lastMove);
    setHistory(snap.history);
    setSnapshots(snapshots.slice(0, idx));
    setResult(null);
    setSelected(null);
    setPendingPromo(null);
  };

  const destMoves = useMemo(() => {
    if (!selected) return [];
    return legalMoves.filter((m) => m.from.row === selected.row && m.from.col === selected.col);
  }, [selected, legalMoves]);

  const handleSquareClick = (r: number, c: number) => {
    if (result || isBotTurn || pendingPromo) return;
    if (selected) {
      const matching = destMoves.filter((m) => m.to.row === r && m.to.col === c);
      if (matching.length === 1) {
        commitMove(matching[0], state);
        return;
      }
      if (matching.length > 1) {
        setPendingPromo(matching);
        return;
      }
    }

    const cell = state.board[r][c];
    if (cell && cell.color === state.turn) {
      if (selected && selected.row === r && selected.col === c) {
        setSelected(null);
      } else {
        setSelected({ row: r, col: c });
      }
      return;
    }
    setSelected(null);
  };

  const rows = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const cols = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const topPlayer: ChessColor = flipped ? 'white' : 'black';
  const bottomPlayer: ChessColor = flipped ? 'black' : 'white';

  const diffLabels = {
    easy: isRu ? 'Легко' : 'Easy',
    medium: isRu ? 'Средне' : 'Medium',
    hard: isRu ? 'Сложно' : 'Hard',
  };

  const renderBar = (color: ChessColor) => {
    const isBot = mode === 'bot' && color !== humanSide;
    const isTurn = state.turn === color && !result;
    return (
      <div className="player-bar">
        <div className="player-identity">
          <div className={`player-avatar ${isTurn ? 'active-turn' : ''}`}>
            {isBot ? <Bot size={18} /> : <User size={18} />}
          </div>
          <div className="player-meta">
            <div className="player-name-row">
              <span className="player-name">
                {mode === 'bot'
                  ? color === humanSide
                    ? isRu
                      ? 'Вы'
                      : 'You'
                    : `${isRu ? 'Бот' : 'Bot'} · ${diffLabels[difficulty]}`
                  : color === 'white'
                  ? isRu
                    ? 'Белые'
                    : 'White'
                  : isRu
                  ? 'Чёрные'
                  : 'Black'}
              </span>
              {isTurn && <span className="turn-badge" />}
            </div>
            <div className="player-sub">
              <span>
                {color === 'white' ? (isRu ? 'Белые' : 'White') : isRu ? 'Чёрные' : 'Black'}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const movePairs = useMemo(() => {
    const pairs: { num: number; w?: string; b?: string }[] = [];
    for (let i = 0; i < history.length; i += 2) {
      pairs.push({
        num: Math.floor(i / 2) + 1,
        w: history[i]?.notation,
        b: history[i + 1]?.notation,
      });
    }
    return pairs;
  }, [history]);

  return (
    <main className="workspace">
      <section className="board-column">
        {renderBar(topPlayer)}

        <div
          className="board-wrapper"
          style={
            {
              '--sq-light': activeTheme.light,
              '--sq-dark': activeTheme.dark,
              '--sq-light-texture': activeTheme.lightTexture ?? 'none',
              '--sq-dark-texture': activeTheme.darkTexture ?? 'none',
              '--coord-on-light': activeTheme.coordOnLight,
              '--coord-on-dark': activeTheme.coordOnDark,
              '--sq-highlight': activeTheme.highlight,
              '--sq-selected': activeTheme.selected,
            } as CSSProperties
          }
        >
          <div className="board-grid">
            {rows.map((r, rIdx) =>
              cols.map((c, cIdx) => {
                const dark = (r + c) % 2 === 1;
                const cell = state.board[r][c];
                const isSel = selected?.row === r && selected?.col === c;
                const isLast =
                  lastMove &&
                  ((lastMove.from.row === r && lastMove.from.col === c) ||
                    (lastMove.to.row === r && lastMove.to.col === c));
                const dest = destMoves.find((m) => m.to.row === r && m.to.col === c);
                const isKingCheck =
                  inCheck && kingCoord && kingCoord.row === r && kingCoord.col === c;

                return (
                  <div
                    key={`${r}-${c}`}
                    className={`square ${dark ? 'dark' : 'light'} ${
                      dest || (cell && cell.color === state.turn) ? 'clickable' : ''
                    }`}
                    onClick={() => handleSquareClick(r, c)}
                  >
                    {highlightLastMove && isLast && <div className="square-overlay last-move" />}
                    {isSel && <div className="square-overlay selected" />}
                    {isKingCheck && <div className="square-overlay check-glow" />}

                    {showCoordinates && cIdx === 0 && <span className="coord-rank">{8 - r}</span>}
                    {showCoordinates && rIdx === 7 && (
                      <span className="coord-file">{FILES[c]}</span>
                    )}

                    {showMoveHints && dest && !dest.captured && <div className="hint-dot" />}
                    {showMoveHints && dest && dest.captured && <div className="hint-capture" />}

                    {cell && <ChessPieceSvg type={cell.type} color={cell.color} />}
                  </div>
                );
              })
            )}
          </div>

          {pendingPromo && (
            <div className="board-modal-backdrop">
              <div className="board-modal">
                <div className="modal-title">{isRu ? 'Превращение пешки' : 'Promote Pawn'}</div>
                <div className="promo-grid">
                  {(['q', 'r', 'b', 'n'] as ChessPieceType[]).map((pt) => {
                    const move = pendingPromo.find((m) => m.promotion === pt);
                    if (!move) return null;
                    return (
                      <button
                        key={pt}
                        className="promo-btn"
                        onClick={() => commitMove(move, state)}
                      >
                        <ChessPieceSvg type={pt} color={state.turn} />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {result && (
            <div className="board-modal-backdrop">
              <div className="board-modal">
                <div className="modal-title">
                  {result.winner === 'draw'
                    ? isRu
                      ? 'Ничья'
                      : 'Draw'
                    : result.winner === 'white'
                    ? isRu
                      ? 'Победа белых'
                      : 'White Won'
                    : isRu
                    ? 'Победа чёрных'
                    : 'Black Won'}
                </div>
                <div className="modal-reason">{result.reason}</div>
                <div className="modal-actions">
                  <button className="btn-primary" onClick={() => startNewGame()}>
                    {isRu ? 'Играть снова' : 'Play Again'}
                  </button>
                  {mode === 'bot' && (
                    <button
                      className="btn-secondary"
                      onClick={() => startNewGame('bot', chessOpp(humanSide))}
                    >
                      {isRu ? 'Сменить цвет' : 'Switch Sides'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {renderBar(bottomPlayer)}
      </section>

      <aside className="side-panel">
        <div className="panel-header">
          <div className="segmented">
            <button
              className={`seg-btn ${mode === 'bot' ? 'active' : ''}`}
              onClick={() => startNewGame('bot', humanSide)}
            >
              {isRu ? 'Против бота' : 'vs Bot'}
            </button>
            <button
              className={`seg-btn ${mode === 'local' ? 'active' : ''}`}
              onClick={() => startNewGame('local', 'white')}
            >
              {isRu ? '2 игрока' : '2 Players'}
            </button>
          </div>

          {mode === 'bot' && (
            <div className="difficulty-row">
              {(['easy', 'medium', 'hard'] as const).map((d) => (
                <button
                  key={d}
                  className={`diff-btn ${difficulty === d ? 'active' : ''}`}
                  onClick={() => setDifficulty(d)}
                >
                  {diffLabels[d]}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="moves-container">
          {movePairs.length === 0 ? (
            <div className="moves-empty">
              <span>{isRu ? 'Классические шахматы · 8×8' : 'Classic Chess · 8×8'}</span>
              <span>{isRu ? 'Сделайте первый ход белыми' : 'Make the first move as White'}</span>
            </div>
          ) : (
            movePairs.map((p) => (
              <div key={p.num} className="move-row">
                <span className="move-num">{p.num}.</span>
                <span className="move-cell">{p.w}</span>
                <span className="move-cell">{p.b ?? ''}</span>
              </div>
            ))
          )}
          <div ref={movesEndRef} />
        </div>

        <div className="status-strip">
          <span>
            {result
              ? result.reason
              : botThinking
              ? isRu
                ? 'Бот думает...'
                : 'Bot is thinking...'
              : inCheck
              ? isRu
                ? 'Шах!'
                : 'Check!'
              : state.turn === 'white'
              ? isRu
                ? 'Ход белых'
                : 'White to move'
              : isRu
              ? 'Ход чёрных'
              : 'Black to move'}
          </span>

          <button className="status-theme-btn" onClick={onOpenSettings}>
            <span className="status-theme-swatch" style={{ backgroundColor: activeTheme.dark }} />
            <span>{activeTheme.name}</span>
          </button>
        </div>

        <div className="panel-footer">
          <button className="btn-primary" onClick={() => startNewGame()}>
            {isRu ? 'Новая игра' : 'New Game'}
          </button>
          <div className="action-grid">
            <button
              className="btn-secondary"
              onClick={handleUndo}
              disabled={snapshots.length === 0 || botThinking}
            >
              <RotateCcw size={14} />
              <span>{isRu ? 'Назад' : 'Undo'}</span>
            </button>
            <button
              className="btn-secondary"
              onClick={() =>
                setResult({ winner: 'draw', reason: isRu ? 'Соглашение' : 'Agreement' })
              }
              disabled={Boolean(result) || history.length === 0}
            >
              <Handshake size={14} />
              <span>{isRu ? 'Ничья' : 'Draw'}</span>
            </button>
            <button
              className="btn-secondary"
              onClick={() =>
                setResult({
                  winner: chessOpp(mode === 'bot' ? humanSide : state.turn),
                  reason: isRu ? 'Сдача' : 'Resign',
                })
              }
              disabled={Boolean(result) || history.length === 0}
            >
              <Flag size={14} />
              <span>{isRu ? 'Сдаться' : 'Resign'}</span>
            </button>
          </div>
        </div>
      </aside>
    </main>
  );
}
