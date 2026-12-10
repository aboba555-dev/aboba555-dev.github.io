import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Bot, Flag, User } from 'lucide-react';
import {
  apply4PCMove,
  choose4PCBotMove,
  createInitial4PCState,
  getLegal4PCMoves,
  isInCheck4PC,
  isValid4PCSquare,
  ORDER_4PC,
  type Coord4,
  type Move4,
  type Player4,
  type State4,
} from '../engine/chess4';
import { ChessPieceSvg } from './ChessPieceSvg';
import type { BoardTheme } from '../data/themes';
import type { Language } from '../data/i18n';
import { playMoveSound } from '../utils/sound';

interface Chess4GameViewProps {
  lang: Language;
  activeTheme: BoardTheme;
  showMoveHints: boolean;
  highlightLastMove: boolean;
  soundEnabled: boolean;
  onOpenSettings: () => void;
}

const PLAYER_COLORS_HEX: Record<Player4, string> = {
  red: '#d64545',
  blue: '#3d7ec7',
  yellow: '#e5b83b',
  green: '#4f9e59',
};

export function Chess4GameView({
  lang,
  activeTheme,
  showMoveHints,
  highlightLastMove,
  soundEnabled,
  onOpenSettings,
}: Chess4GameViewProps) {
  const [state, setState] = useState<State4>(() => createInitial4PCState());
  const [mode, setMode] = useState<'bots' | 'local'>('bots');
  const [selected, setSelected] = useState<Coord4 | null>(null);
  const [lastMove, setLastMove] = useState<Move4 | null>(null);
  const [history, setHistory] = useState<{ player: Player4; notation: string }[]>([]);
  const [botThinking, setBotThinking] = useState(false);

  const movesEndRef = useRef<HTMLDivElement | null>(null);
  const isRu = lang === 'ru';

  useEffect(() => {
    movesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history.length]);

  const legalMoves = useMemo(() => {
    if (state.winner) return [];
    return getLegal4PCMoves(state, state.turn);
  }, [state]);

  const isBotTurn = mode === 'bots' && state.turn !== 'red' && !state.winner;

  const commitMove = (move: Move4, cur: State4) => {
    const mover = cur.turn;
    const next = apply4PCMove(cur, move);
    setState(next);
    setLastMove(move);
    setSelected(null);
    setHistory((prev) => [...prev, { player: mover, notation: move.notation }]);

    if (next.winner) {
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
      const m = choose4PCBotMove(state);
      setBotThinking(false);
      if (m) commitMove(m, state);
    }, 220);
    return () => {
      window.clearTimeout(timer);
      setBotThinking(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBotTurn, state]);

  const startNewGame = (newMode = mode) => {
    setState(createInitial4PCState());
    setMode(newMode);
    setSelected(null);
    setLastMove(null);
    setHistory([]);
  };

  const destMoves = useMemo(() => {
    if (!selected) return [];
    return legalMoves.filter((m) => m.from.row === selected.row && m.from.col === selected.col);
  }, [selected, legalMoves]);

  const handleSquareClick = (r: number, c: number) => {
    if (!isValid4PCSquare(r, c) || state.winner || isBotTurn) return;

    if (selected) {
      const move = destMoves.find((m) => m.to.row === r && m.to.col === c);
      if (move) {
        commitMove(move, state);
        return;
      }
    }

    const cell = state.board[r][c];
    if (cell && !cell.dead && cell.player === state.turn) {
      if (selected && selected.row === r && selected.col === c) {
        setSelected(null);
      } else {
        setSelected({ row: r, col: c });
      }
      return;
    }
    setSelected(null);
  };

  const playerNames: Record<Player4, string> = {
    red: isRu ? 'Красные' : 'Red',
    blue: isRu ? 'Синие' : 'Blue',
    yellow: isRu ? 'Жёлтые' : 'Yellow',
    green: isRu ? 'Зелёные' : 'Green',
  };

  return (
    <main className="workspace">
      <section className="board-column board-column-4pc">
        <div className="players-4pc-bar">
          {ORDER_4PC.map((p) => {
            const active = state.turn === p && !state.winner;
            const dead = state.eliminated[p];
            const inCheck = !dead && isInCheck4PC(state.board, p);
            return (
              <div
                key={p}
                className={`p4-chip ${active ? 'active' : ''} ${dead ? 'dead' : ''}`}
                style={{ '--p4-color': PLAYER_COLORS_HEX[p] } as CSSProperties}
              >
                <span className="p4-dot" />
                <span>{p === 'red' && mode === 'bots' ? (isRu ? 'Вы' : 'You') : playerNames[p]}</span>
                {mode === 'bots' && p !== 'red' ? <Bot size={12} /> : <User size={12} />}
                {inCheck && <span className="p4-check">!</span>}
              </div>
            );
          })}
        </div>

        <div
          className="board-wrapper board-wrapper-4pc"
          style={
            {
              '--sq-light': activeTheme.light,
              '--sq-dark': activeTheme.dark,
              '--sq-light-texture': activeTheme.lightTexture ?? 'none',
              '--sq-dark-texture': activeTheme.darkTexture ?? 'none',
              '--sq-highlight': activeTheme.highlight,
              '--sq-selected': activeTheme.selected,
            } as CSSProperties
          }
        >
          <div className="board-grid-14">
            {Array.from({ length: 14 }, (_, r) =>
              Array.from({ length: 14 }, (_, c) => {
                const valid = isValid4PCSquare(r, c);
                if (!valid) {
                  return <div key={`${r}-${c}`} className="square-void" />;
                }
                const dark = (r + c) % 2 === 1;
                const cell = state.board[r][c];
                const isSel = selected?.row === r && selected?.col === c;
                const isLast =
                  lastMove &&
                  ((lastMove.from.row === r && lastMove.from.col === c) ||
                    (lastMove.to.row === r && lastMove.to.col === c));
                const dest = destMoves.find((m) => m.to.row === r && m.to.col === c);

                return (
                  <div
                    key={`${r}-${c}`}
                    className={`square ${dark ? 'dark' : 'light'} ${
                      dest || (cell && !cell.dead && cell.player === state.turn) ? 'clickable' : ''
                    }`}
                    onClick={() => handleSquareClick(r, c)}
                  >
                    {highlightLastMove && isLast && <div className="square-overlay last-move" />}
                    {isSel && <div className="square-overlay selected" />}
                    {showMoveHints && dest && !dest.captured && <div className="hint-dot" />}
                    {showMoveHints && dest && dest.captured && <div className="hint-capture" />}
                    {cell && (
                      <ChessPieceSvg
                        type={cell.type}
                        color={cell.dead ? 'dead' : cell.player}
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>

          {state.winner && (
            <div className="board-modal-backdrop">
              <div className="board-modal">
                <div className="modal-title">
                  {isRu ? `Победа: ${playerNames[state.winner]}` : `${playerNames[state.winner]} Won!`}
                </div>
                <div className="modal-reason">
                  {isRu ? 'Последний выживший игрок' : 'Last player standing'}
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
      </section>

      <aside className="side-panel">
        <div className="panel-header">
          <div className="segmented">
            <button
              className={`seg-btn ${mode === 'bots' ? 'active' : ''}`}
              onClick={() => startNewGame('bots')}
            >
              {isRu ? '1 vs 3 бота' : '1 vs 3 Bots'}
            </button>
            <button
              className={`seg-btn ${mode === 'local' ? 'active' : ''}`}
              onClick={() => startNewGame('local')}
            >
              {isRu ? '4 игрока' : '4 Players'}
            </button>
          </div>
        </div>

        <div className="moves-container">
          {history.length === 0 ? (
            <div className="moves-empty">
              <span>{isRu ? 'Шахматы 4 игрока · 14×14' : '4-Player Chess · 14×14'}</span>
              <span>{isRu ? 'Ход по часовой стрелке' : 'Clockwise turn order'}</span>
            </div>
          ) : (
            history.map((h, i) => (
              <div key={i} className="move-row-4pc">
                <span className="move-num">{i + 1}.</span>
                <span
                  className="p4-dot-sm"
                  style={{ backgroundColor: PLAYER_COLORS_HEX[h.player] }}
                />
                <span className="move-cell">{h.notation}</span>
              </div>
            ))
          )}
          <div ref={movesEndRef} />
        </div>

        <div className="status-strip">
          <span>
            {state.winner
              ? playerNames[state.winner]
              : botThinking
              ? `${playerNames[state.turn]}...`
              : `${isRu ? 'Ход:' : 'Turn:'} ${playerNames[state.turn]}`}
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
              disabled={Boolean(state.winner) || isBotTurn}
              onClick={() => {
                // Eliminate current human player
                const nextElim = { ...state.eliminated, [state.turn]: true };
                const alive = ORDER_4PC.filter((p) => !nextElim[p]);
                const winner = alive.length === 1 ? alive[0] : null;
                const nextTurn = alive[0] ?? state.turn;
                setState({
                  ...state,
                  eliminated: nextElim,
                  winner,
                  turn: nextTurn,
                });
              }}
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
