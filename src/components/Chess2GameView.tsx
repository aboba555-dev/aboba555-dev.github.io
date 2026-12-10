import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Bot, Flag, User } from 'lucide-react';
import {
  applyChess2Move,
  CHESS2_COLS,
  CHESS2_ROWS,
  chess2Opp,
  chooseChess2BotMove,
  createInitialChess2Board,
  getChess2MovesForPiece,
  type Chess2Board,
  type Chess2Color,
  type Chess2Move,
  type Coord2,
} from '../engine/chess2';
import { Chess2PieceSvg } from './Chess2PieceSvg';
import type { BoardTheme } from '../data/themes';
import type { Language } from '../data/i18n';
import { playMoveSound } from '../utils/sound';

interface Chess2GameViewProps {
  lang: Language;
  activeTheme: BoardTheme;
  soundEnabled: boolean;
  flipped: boolean;
  onOpenSettings: () => void;
}

export function Chess2GameView({
  lang,
  activeTheme,
  soundEnabled,
  flipped,
  onOpenSettings,
}: Chess2GameViewProps) {
  const [board, setBoard] = useState<Chess2Board>(() => createInitialChess2Board());
  const [turn, setTurn] = useState<Chess2Color>('white');
  const [mode, setMode] = useState<'bot' | 'local'>('bot');
  const [selected, setSelected] = useState<Coord2 | null>(null);
  const [lastMove, setLastMove] = useState<Chess2Move | null>(null);
  const [history, setHistory] = useState<Chess2Move[]>([]);
  const [winner, setWinner] = useState<Chess2Color | null>(null);
  const [botThinking, setBotThinking] = useState(false);

  const movesEndRef = useRef<HTMLDivElement | null>(null);
  const isRu = lang === 'ru';

  useEffect(() => {
    movesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history.length]);

  const isBotTurn = mode === 'bot' && turn === 'black' && !winner;

  const commitMove = (move: Chess2Move, curBoard: Chess2Board, curTurn: Chess2Color) => {
    const res = applyChess2Move(curBoard, move);
    setBoard(res.board);
    setLastMove(move);
    setHistory((prev) => [...prev, move]);
    setSelected(null);

    if (res.winner) {
      setWinner(res.winner);
      playMoveSound('end', soundEnabled);
    } else {
      setTurn(chess2Opp(curTurn));
      if (move.captured || move.aoeCleared) {
        playMoveSound('capture', soundEnabled);
      } else {
        playMoveSound('move', soundEnabled);
      }
    }
  };

  useEffect(() => {
    if (!isBotTurn) return;
    setBotThinking(true);
    const timer = window.setTimeout(() => {
      const m = chooseChess2BotMove(board, turn);
      setBotThinking(false);
      if (m) commitMove(m, board, turn);
    }, 240);
    return () => {
      window.clearTimeout(timer);
      setBotThinking(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBotTurn, board, turn]);

  const startNewGame = (newMode = mode) => {
    setBoard(createInitialChess2Board());
    setTurn('white');
    setMode(newMode);
    setSelected(null);
    setLastMove(null);
    setHistory([]);
    setWinner(null);
  };

  const selectedMoves = useMemo(() => {
    if (!selected || winner || isBotTurn) return [];
    return getChess2MovesForPiece(board, selected);
  }, [board, selected, winner, isBotTurn]);

  const handleSquareClick = (r: number, c: number) => {
    if (winner || isBotTurn) return;

    if (selected) {
      const move = selectedMoves.find((m) => m.to.row === r && m.to.col === c);
      if (move) {
        commitMove(move, board, turn);
        return;
      }
    }

    const cell = board[r][c];
    if (cell && cell.color === turn && !cell.asleep) {
      if (selected && selected.row === r && selected.col === c) {
        setSelected(null);
      } else {
        setSelected({ row: r, col: c });
      }
      return;
    }
    setSelected(null);
  };

  const rows = flipped
    ? Array.from({ length: CHESS2_ROWS }, (_, i) => CHESS2_ROWS - 1 - i)
    : Array.from({ length: CHESS2_ROWS }, (_, i) => i);
  const cols = flipped
    ? Array.from({ length: CHESS2_COLS }, (_, i) => CHESS2_COLS - 1 - i)
    : Array.from({ length: CHESS2_COLS }, (_, i) => i);

  const glowClass = turn === 'white' ? 'c2-glow-white' : 'c2-glow-black';

  return (
    <main className="workspace">
      <section className="board-column board-column-c2">
        <div className="player-bar">
          <div className="player-identity">
            <div className={`player-avatar ${turn === 'black' && !winner ? 'active-turn' : ''}`}>
              {mode === 'bot' ? <Bot size={18} /> : <User size={18} />}
            </div>
            <div className="player-meta">
              <div className="player-name-row">
                <span className="player-name">
                  {mode === 'bot' ? (isRu ? 'Бот · Шахматы 2' : 'Bot · Chess 2') : isRu ? 'Чёрные' : 'Black'}
                </span>
                {turn === 'black' && !winner && <span className="turn-badge" />}
              </div>
              <div className="player-sub">16×16 · Ultra Chess</div>
            </div>
          </div>
        </div>

        <div
          className="board-wrapper board-wrapper-c2"
          style={
            {
              '--sq-light': activeTheme.light,
              '--sq-dark': activeTheme.dark,
              '--sq-light-texture': activeTheme.lightTexture ?? 'none',
              '--sq-dark-texture': activeTheme.darkTexture ?? 'none',
            } as CSSProperties
          }
        >
          <div className="board-grid-16x12">
            {rows.map((r) =>
              cols.map((c) => {
                const dark = (r + c) % 2 === 1;
                const cell = board[r][c];
                const isSel = selected?.row === r && selected?.col === c;
                const moveDest = selectedMoves.find((m) => m.to.row === r && m.to.col === c);
                const isLast =
                  lastMove &&
                  ((lastMove.from.row === r && lastMove.from.col === c) ||
                    (lastMove.to.row === r && lastMove.to.col === c));

                return (
                  <div
                    key={`${r}-${c}`}
                    className={`square ${dark ? 'dark' : 'light'} ${
                      moveDest || (cell && cell.color === turn && !cell.asleep) ? 'clickable' : ''
                    }`}
                    onClick={() => handleSquareClick(r, c)}
                  >
                    {isLast && <div className="square-overlay c2-last" />}
                    {isSel && <div className={`square-overlay ${glowClass}`} />}
                    {moveDest && <div className={`square-overlay ${glowClass}`} />}

                    {cell && (
                      <Chess2PieceSvg
                        type={cell.type}
                        color={cell.color}
                        asleep={cell.asleep}
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>

          {winner && (
            <div className="board-modal-backdrop">
              <div className="board-modal">
                <div className="modal-title">
                  {winner === 'white'
                    ? isRu
                      ? 'Победа белых'
                      : 'White Won'
                    : isRu
                    ? 'Победа чёрных'
                    : 'Black Won'}
                </div>
                <div className="modal-reason">
                  {isRu ? 'Все короли соперника повержены' : 'All enemy kings defeated'}
                </div>
                <div className="modal-actions">
                  <button className="btn-primary" onClick={() => startNewGame()}>
                    {isRu ? 'Играть снова' : 'Play Again'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="player-bar">
          <div className="player-identity">
            <div className={`player-avatar ${turn === 'white' && !winner ? 'active-turn' : ''}`}>
              <User size={18} />
            </div>
            <div className="player-meta">
              <div className="player-name-row">
                <span className="player-name">
                  {mode === 'bot' ? (isRu ? 'Вы' : 'You') : isRu ? 'Белые' : 'White'}
                </span>
                {turn === 'white' && !winner && <span className="turn-badge" />}
              </div>
              <div className="player-sub">{isRu ? 'Белые' : 'White'}</div>
            </div>
          </div>
        </div>
      </section>

      <aside className="side-panel">
        <div className="panel-header">
          <div className="segmented">
            <button
              className={`seg-btn ${mode === 'bot' ? 'active' : ''}`}
              onClick={() => startNewGame('bot')}
            >
              {isRu ? 'Против бота' : 'vs Bot'}
            </button>
            <button
              className={`seg-btn ${mode === 'local' ? 'active' : ''}`}
              onClick={() => startNewGame('local')}
            >
              {isRu ? '2 игрока' : '2 Players'}
            </button>
          </div>
        </div>

        <div className="c2-legend">
          <div className="c2-legend-item">
            <strong>{isRu ? 'Стены / Колёса' : 'Walls / Wheels'}:</strong>{' '}
            {isRu ? 'вал в центре и пилы' : 'frontline wall & rolling wheels'}
          </div>
          <div className="c2-legend-item">
            <strong>{isRu ? 'Арбалеты / Пушки' : 'Crossbows / Cannons'}:</strong>{' '}
            {isRu ? 'дальние залпы и перескок' : 'ranged shots & screen jump'}
          </div>
          <div className="c2-legend-item">
            <strong>{isRu ? 'Призрак / Единорог / Слон' : 'Ghost / Unicorn / Elephant'}:</strong>{' '}
            {isRu ? 'фазирование и прыжки' : 'phasing & long leaps'}
          </div>
          <div className="c2-legend-item">
            <strong>{isRu ? 'Конь (Zz) / Нова-Ферзь' : 'Knight (Zz) / Nova Queen'}:</strong>{' '}
            {isRu ? 'сон 1 ход / взрыв 3×3' : '1-turn sleep / 3×3 blast'}
          </div>
        </div>

        <div className="moves-container">
          {history.length === 0 ? (
            <div className="moves-empty">
              <span>{isRu ? 'Шахматы 2 · 16×16' : 'Chess 2 · 16×16'}</span>
              <span>{isRu ? 'Сделайте первый ход белыми' : 'Make the first move as White'}</span>
            </div>
          ) : (
            Array.from({ length: Math.ceil(history.length / 2) }, (_, idx) => (
              <div key={idx} className="move-row">
                <span className="move-num">{idx + 1}.</span>
                <span className="move-cell">{history[idx * 2]?.notation}</span>
                <span className="move-cell">{history[idx * 2 + 1]?.notation ?? ''}</span>
              </div>
            ))
          )}
          <div ref={movesEndRef} />
        </div>

        <div className="status-strip">
          <span>
            {winner
              ? winner === 'white'
                ? isRu
                  ? 'Победа белых'
                  : 'White Won'
                : isRu
                ? 'Победа чёрных'
                : 'Black Won'
              : botThinking
              ? isRu
                ? 'Бот думает...'
                : 'Bot is thinking...'
              : turn === 'white'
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
              style={{ gridColumn: 'span 3' }}
              disabled={Boolean(winner) || history.length === 0}
              onClick={() => setWinner(chess2Opp(mode === 'bot' ? 'white' : turn))}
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
