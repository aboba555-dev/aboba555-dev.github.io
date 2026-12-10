import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  Bot,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  CircleDot,
  Crown,
  Flag,
  Grid2x2,
  Handshake,
  Languages,
  RotateCcw,
  RefreshCw,
  SearchCheck,
  Settings,
  Swords,
  User,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  applyMove,
  boardHash,
  coordToNotation,
  countPieces,
  createInitialBoard,
  getLegalMoves,
  isDarkSquare,
  isSameCoord,
  opponent,
} from './engine/checkers';
import { chooseBotMove } from './engine/bot';
import {
  analyzeGameAsync,
  CLASSIFICATION_META,
  type GameAnalysis,
} from './engine/analysis';
import {
  applyEloResult,
  BOT_RATINGS,
  loadRatingProfile,
  MIN_RATED_PLIES,
  saveRatingProfile,
  type RatingProfile,
} from './engine/rating';
import type {
  Board,
  BotDifficulty,
  CheckersVariant,
  Coord,
  GameMode,
  GameResult,
  Move,
  Player,
} from './engine/types';
import { playMoveSound } from './utils/sound';
import { DEFAULT_SETTINGS, getBoardTheme, type UserSettings } from './data/themes';
import { TRANSLATIONS, type MoveClassification } from './data/i18n';
import { SettingsModal } from './components/SettingsModal';
import { ChessGameView } from './components/ChessGameView';
import { Chess4GameView } from './components/Chess4GameView';
import { Chess2GameView } from './components/Chess2GameView';

type ActiveGame = 'checkers' | 'chess' | 'chess4' | 'chess2';

interface HistoryEntry {
  move: Move;
  player: Player;
}

interface Snapshot {
  board: Board;
  turn: Player;
  lastMove: Move | null;
  history: HistoryEntry[];
  kingOnlyPlies: number;
  positionCounts: Record<string, number>;
}

const SETTINGS_STORAGE_KEY = 'checkers-settings-v1';

function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

function evalToWhitePercent(evalWhite: number): number {
  if (evalWhite >= 50000) return 97;
  if (evalWhite <= -50000) return 3;
  // Sigmoid mapping: +/- 400 cp maps smoothly between ~12% and ~88%
  const clamped = Math.max(-1200, Math.min(1200, evalWhite));
  const pct = 50 + 45 * Math.tanh(clamped / 450);
  return Math.max(4, Math.min(96, pct));
}

export function App() {
  const [activeGame, setActiveGame] = useState<ActiveGame>('checkers');
  const [board, setBoard] = useState<Board>(() => createInitialBoard());
  const [turn, setTurn] = useState<Player>('white');
  const [mode, setMode] = useState<GameMode>('bot');
  const [variant, setVariant] = useState<CheckersVariant>('russian');
  const [difficulty, setDifficulty] = useState<BotDifficulty>('medium');
  const [humanSide, setHumanSide] = useState<Player>('white');
  const [flipped, setFlipped] = useState<boolean>(false);
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);

  const [ratingProfile, setRatingProfile] = useState<RatingProfile>(() => loadRatingProfile());
  const [lastRatingDelta, setLastRatingDelta] = useState<number | null>(null);
  const [ratedThisGame, setRatedThisGame] = useState<boolean>(false);

  const [selected, setSelected] = useState<Coord | null>(null);
  const [chainStep, setChainStep] = useState<number>(0);
  const [chainMoves, setChainMoves] = useState<Move[] | null>(null);
  const [chainBoard, setChainBoard] = useState<Board | null>(null);
  const [ghostCaptures, setGhostCaptures] = useState<Coord[]>([]);

  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [kingOnlyPlies, setKingOnlyPlies] = useState<number>(0);
  const [positionCounts, setPositionCounts] = useState<Record<string, number>>(() => ({
    [boardHash(createInitialBoard(), 'white')]: 1,
  }));
  const [result, setResult] = useState<GameResult | null>(null);
  const [botThinking, setBotThinking] = useState<boolean>(false);

  // Post-game review state
  const [analysis, setAnalysis] = useState<GameAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [analysisProgress, setAnalysisProgress] = useState<{ done: number; total: number } | null>(
    null
  );
  const [reviewMode, setReviewMode] = useState<boolean>(false);
  const [reviewPly, setReviewPly] = useState<number>(-1); // -1 = initial board, 0..n-1 = after ply

  const movesEndRef = useRef<HTMLDivElement | null>(null);

  const t = TRANSLATIONS[settings.lang] ?? TRANSLATIONS.ru;
  const soundEnabled = settings.soundEnabled;
  const activeTheme = useMemo(() => getBoardTheme(settings.boardThemeId), [settings.boardThemeId]);

  useEffect(() => {
    document.title = t.appTitle;
  }, [t.appTitle]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }, [settings]);

  useEffect(() => {
    if (!reviewMode) {
      movesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [history.length, reviewMode]);

  const legalMoves = useMemo(() => {
    if (result || reviewMode) return [];
    return getLegalMoves(board, turn, variant);
  }, [board, turn, result, reviewMode, variant]);

  const hasMandatoryCapture = useMemo(
    () => legalMoves.some((m) => m.captures.length > 0),
    [legalMoves]
  );

  // Active board to display (review mode overrides live board)
  const activeBoard = useMemo(() => {
    if (reviewMode && analysis) {
      if (reviewPly < 0) return createInitialBoard();
      return analysis.moves[reviewPly]?.boardAfter ?? board;
    }
    return chainBoard ?? board;
  }, [reviewMode, analysis, reviewPly, chainBoard, board]);

  const displayedLastMove = useMemo(() => {
    if (reviewMode && analysis) {
      return reviewPly >= 0 ? analysis.moves[reviewPly]?.move ?? null : null;
    }
    return lastMove;
  }, [reviewMode, analysis, reviewPly, lastMove]);

  const isBotTurn = mode === 'bot' && turn !== humanSide && !result && !reviewMode;

  const finalizeGame = (nextResult: GameResult, totalPlies: number) => {
    setResult(nextResult);
    playMoveSound('end', soundEnabled);

    if (mode === 'bot' && totalPlies >= MIN_RATED_PLIES) {
      const outcome: 'win' | 'draw' | 'loss' =
        nextResult.winner === 'draw'
          ? 'draw'
          : nextResult.winner === humanSide
          ? 'win'
          : 'loss';

      const { nextProfile, delta } = applyEloResult(
        ratingProfile,
        BOT_RATINGS[difficulty],
        outcome
      );
      setRatingProfile(nextProfile);
      saveRatingProfile(nextProfile);
      setLastRatingDelta(delta);
      setRatedThisGame(true);
    } else {
      setLastRatingDelta(null);
      setRatedThisGame(false);
    }
  };

  const commitMove = (move: Move, currentBoard: Board, currentTurn: Player) => {
    const movingPiece = currentBoard[move.from.row][move.from.col];
    const snap: Snapshot = {
      board: currentBoard,
      turn: currentTurn,
      lastMove,
      history,
      kingOnlyPlies,
      positionCounts,
    };

    const nextBoard = applyMove(currentBoard, move);
    const nextTurn = opponent(currentTurn);
    const nextHistory = [...history, { move, player: currentTurn }];

    const isKingOnly = movingPiece?.type === 'king' && move.captures.length === 0;
    const nextKingPlies = isKingOnly ? kingOnlyPlies + 1 : 0;

    const hash = boardHash(nextBoard, nextTurn);
    const nextCounts = {
      ...positionCounts,
      [hash]: (positionCounts[hash] || 0) + 1,
    };

    setSelected(null);
    setChainStep(0);
    setChainMoves(null);
    setChainBoard(null);
    setGhostCaptures([]);

    setSnapshots((prev) => [...prev, snap]);
    setBoard(nextBoard);
    setTurn(nextTurn);
    setLastMove(move);
    setHistory(nextHistory);
    setKingOnlyPlies(nextKingPlies);
    setPositionCounts(nextCounts);

    const counts = countPieces(nextBoard);
    const nextMoves = getLegalMoves(nextBoard, nextTurn, variant);

    let nextResult: GameResult | null = null;
    if (counts[nextTurn].total === 0) {
      nextResult = { winner: currentTurn, reason: 'no_pieces' };
    } else if (nextMoves.length === 0) {
      nextResult = { winner: currentTurn, reason: 'no_moves' };
    } else if (nextCounts[hash] >= 3) {
      nextResult = { winner: 'draw', reason: 'repetition' };
    } else if (nextKingPlies >= 30) {
      nextResult = { winner: 'draw', reason: 'thirty_moves' };
    }

    if (nextResult) {
      finalizeGame(nextResult, nextHistory.length);
    } else if (move.promoted) {
      playMoveSound('promote', soundEnabled);
    } else if (move.captures.length > 0) {
      playMoveSound('capture', soundEnabled);
    } else {
      playMoveSound('move', soundEnabled);
    }
  };

  useEffect(() => {
    if (!isBotTurn) return;
    setBotThinking(true);
    const timer = window.setTimeout(() => {
      const botMove = chooseBotMove(board, turn, difficulty, variant);
      setBotThinking(false);
      if (botMove) {
        commitMove(botMove, board, turn);
      }
    }, 260);

    return () => {
      window.clearTimeout(timer);
      setBotThinking(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBotTurn, board, turn, difficulty, variant]);

  const startNewGame = (
    newMode?: GameMode,
    newSide?: Player,
    newVariant?: CheckersVariant
  ) => {
    const initial = createInitialBoard();
    const targetMode = newMode ?? mode;
    const targetSide = newSide ?? humanSide;
    const targetVariant = newVariant ?? variant;

    setBoard(initial);
    setTurn('white');
    setMode(targetMode);
    setVariant(targetVariant);
    setHumanSide(targetSide);
    setFlipped(targetMode === 'bot' && targetSide === 'black');
    setSelected(null);
    setChainStep(0);
    setChainMoves(null);
    setChainBoard(null);
    setGhostCaptures([]);
    setLastMove(null);
    setHistory([]);
    setSnapshots([]);
    setKingOnlyPlies(0);
    setPositionCounts({ [boardHash(initial, 'white')]: 1 });
    setResult(null);
    setLastRatingDelta(null);
    setRatedThisGame(false);
    setAnalysis(null);
    setAnalyzing(false);
    setAnalysisProgress(null);
    setReviewMode(false);
    setReviewPly(-1);
  };

  const handleUndo = () => {
    if (snapshots.length === 0 || botThinking || reviewMode) return;
    if (chainMoves) {
      setSelected(null);
      setChainStep(0);
      setChainMoves(null);
      setChainBoard(null);
      setGhostCaptures([]);
      return;
    }

    const stepsBack = mode === 'bot' && turn === humanSide && snapshots.length >= 2 ? 2 : 1;
    const targetIndex = Math.max(0, snapshots.length - stepsBack);
    const target = snapshots[targetIndex];

    setBoard(target.board);
    setTurn(target.turn);
    setLastMove(target.lastMove);
    setHistory(target.history);
    setKingOnlyPlies(target.kingOnlyPlies);
    setPositionCounts(target.positionCounts);
    setSnapshots(snapshots.slice(0, targetIndex));
    setResult(null);
    setSelected(null);
  };

  const startGameReview = async () => {
    if (history.length === 0 || analyzing) return;
    if (analysis) {
      setReviewMode(true);
      setReviewPly(analysis.moves.length - 1);
      return;
    }

    setAnalyzing(true);
    setAnalysisProgress({ done: 0, total: history.length });
    const computed = await analyzeGameAsync(history, variant, (done, total) => {
      setAnalysisProgress({ done, total });
    });
    setAnalysis(computed);
    setAnalyzing(false);
    setAnalysisProgress(null);
    setReviewMode(true);
    setReviewPly(computed.moves.length - 1);
  };

  const activeMovesForSelection = useMemo(() => {
    if (!selected) return [];
    if (chainMoves) return chainMoves;
    return legalMoves.filter((m) => isSameCoord(m.from, selected));
  }, [selected, chainMoves, legalMoves]);

  const nextStepDestinations = useMemo(() => {
    const dests: { coord: Coord; isCapture: boolean }[] = [];
    for (const m of activeMovesForSelection) {
      const nextCoord = m.path[chainStep + 1];
      if (!nextCoord) continue;
      if (!dests.some((d) => isSameCoord(d.coord, nextCoord))) {
        dests.push({ coord: nextCoord, isCapture: m.captures.length > 0 });
      }
    }
    return dests;
  }, [activeMovesForSelection, chainStep]);

  const handleSquareClick = (row: number, col: number) => {
    if (result || isBotTurn || reviewMode) return;
    const clicked: Coord = { row, col };

    const isDest = nextStepDestinations.some((d) => isSameCoord(d.coord, clicked));
    if (selected && isDest) {
      const matching = activeMovesForSelection.filter((m) =>
        isSameCoord(m.path[chainStep + 1], clicked)
      );

      if (matching.length === 1 && matching[0].path.length === chainStep + 2) {
        commitMove(matching[0], board, turn);
        return;
      }

      const sample = matching[0];
      const nextStepIdx = chainStep + 1;
      const baseBoard = chainBoard ?? board.map((r) => r.map((c) => (c ? { ...c } : null)));
      const piece = baseBoard[selected.row][selected.col];
      if (piece) {
        baseBoard[selected.row][selected.col] = null;
        const promotedNow =
          piece.type === 'man' && (turn === 'white' ? row === 0 : row === 7);
        baseBoard[row][col] = {
          player: piece.player,
          type: promotedNow ? 'king' : piece.type,
        };
      }

      setChainBoard(baseBoard);
      setChainMoves(matching);
      setChainStep(nextStepIdx);
      setSelected(clicked);
      setGhostCaptures((prev) => [...prev, sample.captures[chainStep]]);
      playMoveSound('capture', soundEnabled);
      return;
    }

    if (chainMoves) return;

    const cell = activeBoard[row][col];
    if (cell && cell.player === turn) {
      const pieceHasMoves = legalMoves.some((m) => isSameCoord(m.from, clicked));
      if (pieceHasMoves) {
        setSelected(isSameCoord(selected, clicked) ? null : clicked);
        return;
      }
    }

    setSelected(null);
  };

  const counts = useMemo(() => countPieces(activeBoard), [activeBoard]);
  const whiteScore = counts.white.men + counts.white.kings * 3;
  const blackScore = counts.black.men + counts.black.kings * 3;
  const whiteAdv = whiteScore - blackScore;
  const blackAdv = blackScore - whiteScore;

  const topPlayer: Player = flipped ? 'white' : 'black';
  const bottomPlayer: Player = flipped ? 'black' : 'white';

  const diffLabels: Record<BotDifficulty, string> = {
    easy: t.diffEasy,
    medium: t.diffMedium,
    hard: t.diffHard,
  };

  const getPlayerLabel = (p: Player) => {
    if (mode === 'bot') {
      if (p === humanSide) return t.you;
      return `${t.bot} · ${diffLabels[difficulty]}`;
    }
    return p === 'white' ? t.white : t.black;
  };

  const getPlayerRating = (p: Player): number | null => {
    if (mode !== 'bot') return null;
    return p === humanSide ? ratingProfile.rating : BOT_RATINGS[difficulty];
  };

  const renderPlayerBar = (player: Player) => {
    const isTurn = turn === player && !result && !reviewMode;
    const isBot = mode === 'bot' && player !== humanSide;
    const adv = player === 'white' ? whiteAdv : blackAdv;
    const pieceCount = counts[player].total;
    const elo = getPlayerRating(player);

    return (
      <div className="player-bar">
        <div className="player-identity">
          <div className={`player-avatar ${isTurn ? 'active-turn' : ''}`}>
            {isBot ? <Bot size={18} /> : <User size={18} />}
          </div>
          <div className="player-meta">
            <div className="player-name-row">
              <span className="player-name">{getPlayerLabel(player)}</span>
              {elo !== null && <span className="rating-pill">{elo}</span>}
              {isTurn && <span className="turn-badge" title={t.turnNow} />}
            </div>
            <div className="player-sub">
              <span>{player === 'white' ? t.white : t.black}</span>
              <span>·</span>
              <span>
                {t.piecesCount}: {pieceCount}
              </span>
            </div>
          </div>
        </div>
        {adv > 0 && <div className="material-pill">+{adv}</div>}
      </div>
    );
  };

  const getResultText = (res: GameResult): { title: string; reason: string } => {
    if (res.winner === 'draw') {
      const map: Record<GameResult['reason'], string> = {
        draw_agreement: t.reasonDrawAgreement,
        repetition: t.reasonRepetition,
        thirty_moves: t.reasonThirtyMoves,
        no_pieces: '',
        no_moves: '',
        resign: '',
      };
      return { title: t.drawTitle, reason: map[res.reason] || '' };
    }

    const title = res.winner === 'white' ? t.winWhite : t.winBlack;
    const map: Record<GameResult['reason'], string> = {
      no_pieces: t.reasonNoPieces,
      no_moves: t.reasonNoMoves,
      resign: t.reasonResign,
      draw_agreement: '',
      repetition: '',
      thirty_moves: '',
    };
    return { title, reason: map[res.reason] || '' };
  };

  const movePairs = useMemo(() => {
    const pairs: { num: number; white?: string; black?: string; wIdx: number; bIdx: number }[] = [];
    for (let i = 0; i < history.length; i += 2) {
      pairs.push({
        num: Math.floor(i / 2) + 1,
        white: history[i]?.move.notation,
        black: history[i + 1]?.move.notation,
        wIdx: i,
        bIdx: i + 1,
      });
    }
    return pairs;
  }, [history]);

  const rows = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const cols = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

  const resultModal = result && !reviewMode ? getResultText(result) : null;
  const activeReviewMove = reviewMode && analysis && reviewPly >= 0 ? analysis.moves[reviewPly] : null;
  const evalWhitePct = activeReviewMove ? evalToWhitePercent(activeReviewMove.evalWhite) : 50;

  const getClsLabel = (cls: MoveClassification): string => {
    const key = `cls_${cls}` as keyof typeof t;
    return String(t[key]);
  };

  return (
    <div className="app-shell">
      {/* Slim Left Navigation Rail */}
      <aside className="nav-rail" aria-label={t.brandName}>
        <div className="brand-mark" title={t.brandName}>
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <circle cx="11" cy="17" r="8" fill="#81b64c" />
            <circle cx="11" cy="17" r="5" stroke="#211f1c" strokeWidth="1.5" />
            <circle cx="17" cy="11" r="8" fill="#e8e4da" stroke="#211f1c" strokeWidth="1.5" />
            <circle cx="17" cy="11" r="4.5" stroke="#b8b2a4" strokeWidth="1.2" />
          </svg>
        </div>

        <button
          className={`rail-btn ${activeGame === 'checkers' ? 'active' : ''}`}
          onClick={() => setActiveGame('checkers')}
          title={settings.lang === 'ru' ? 'Шашки' : 'Checkers'}
        >
          <CircleDot size={20} />
        </button>

        <button
          className={`rail-btn ${activeGame === 'chess' ? 'active' : ''}`}
          onClick={() => setActiveGame('chess')}
          title={settings.lang === 'ru' ? 'Шахматы' : 'Chess'}
        >
          <Crown size={20} />
        </button>

        <button
          className={`rail-btn ${activeGame === 'chess4' ? 'active' : ''}`}
          onClick={() => setActiveGame('chess4')}
          title={settings.lang === 'ru' ? 'Шахматы 4 игрока' : '4-Player Chess'}
        >
          <Grid2x2 size={20} />
        </button>

        <button
          className={`rail-btn ${activeGame === 'chess2' ? 'active' : ''}`}
          onClick={() => setActiveGame('chess2')}
          title={settings.lang === 'ru' ? 'Шахматы 2 (16×16)' : 'Chess 2 (16×16)'}
        >
          <Swords size={20} />
        </button>

        <div className="rail-divider" />

        {activeGame === 'checkers' && (
          <>
            <button
              className={`rail-btn ${mode === 'bot' ? 'active' : ''}`}
              onClick={() => startNewGame('bot', humanSide)}
              title={t.modeBot}
            >
              <Bot size={20} />
            </button>

            <button
              className={`rail-btn ${mode === 'local' ? 'active' : ''}`}
              onClick={() => startNewGame('local', 'white')}
              title={t.modeLocal}
            >
              <Users size={20} />
            </button>
          </>
        )}

        <button
          className="rail-btn"
          onClick={() => setFlipped((f) => !f)}
          title={t.flipBoard}
        >
          <RefreshCw size={19} />
        </button>

        <div className="rail-spacer" />

        <button
          className="rail-btn"
          onClick={() =>
            setSettings((prev) => ({ ...prev, lang: prev.lang === 'ru' ? 'en' : 'ru' }))
          }
          title={t.languageLabel}
        >
          <Languages size={19} />
        </button>

        <button
          className="rail-btn"
          onClick={() => setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))}
          title={soundEnabled ? t.soundOn : t.soundOff}
        >
          {soundEnabled ? <Volume2 size={19} /> : <VolumeX size={19} />}
        </button>

        <button
          className={`rail-btn ${settingsOpen ? 'active' : ''}`}
          onClick={() => setSettingsOpen(true)}
          title={t.settingsTitle}
        >
          <Settings size={19} />
        </button>
      </aside>

      {activeGame === 'chess' && (
        <ChessGameView
          lang={settings.lang}
          activeTheme={activeTheme}
          showCoordinates={settings.showCoordinates}
          showMoveHints={settings.showMoveHints}
          highlightLastMove={settings.highlightLastMove}
          soundEnabled={soundEnabled}
          flipped={flipped}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {activeGame === 'chess4' && (
        <Chess4GameView
          lang={settings.lang}
          activeTheme={activeTheme}
          showMoveHints={settings.showMoveHints}
          highlightLastMove={settings.highlightLastMove}
          soundEnabled={soundEnabled}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {activeGame === 'chess2' && (
        <Chess2GameView
          lang={settings.lang}
          activeTheme={activeTheme}
          soundEnabled={soundEnabled}
          flipped={flipped}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {/* Main Workspace (Checkers) */}
      {activeGame === 'checkers' && (
      <main className="workspace">
        {/* Center Board Column */}
        <section className="board-column">
          {renderPlayerBar(topPlayer)}

          <div className="board-row-with-eval">
            {reviewMode && analysis && (
              <div className={`eval-bar ${flipped ? 'flipped' : ''}`} title="Evaluation">
                <div className="eval-bar-white" style={{ height: `${evalWhitePct}%` }} />
              </div>
            )}

            <div
              className={`board-wrapper piece-style-${settings.pieceStyle}`}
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
                {rows.map((r, rVisualIdx) =>
                  cols.map((c, cVisualIdx) => {
                    const dark = isDarkSquare(r, c);
                    const coord: Coord = { row: r, col: c };
                    const cell = activeBoard[r][c];
                    const isSelected = !reviewMode && isSameCoord(selected, coord);
                    const isLastMoveSquare =
                      displayedLastMove &&
                      (isSameCoord(displayedLastMove.from, coord) ||
                        isSameCoord(displayedLastMove.to, coord));
                    const destInfo = reviewMode
                      ? undefined
                      : nextStepDestinations.find((d) => isSameCoord(d.coord, coord));
                    const isMovable =
                      !reviewMode &&
                      !result &&
                      !isBotTurn &&
                      !chainMoves &&
                      legalMoves.some((m) => isSameCoord(m.from, coord));
                    const isGhost = !reviewMode && ghostCaptures.some((g) => isSameCoord(g, coord));

                    const showRank = cVisualIdx === 0;
                    const showFile = rVisualIdx === 7;

                    return (
                      <div
                        key={`${r}-${c}`}
                        className={`square ${dark ? 'dark' : 'light'} ${
                          destInfo || isMovable || isSelected ? 'clickable' : ''
                        }`}
                        onClick={() => handleSquareClick(r, c)}
                        data-coord={coordToNotation(coord)}
                      >
                        {settings.highlightLastMove && isLastMoveSquare && (
                          <div className="square-overlay last-move" />
                        )}
                        {isSelected && <div className="square-overlay selected" />}

                        {settings.showCoordinates && showRank && (
                          <span className="coord-rank">{8 - r}</span>
                        )}
                        {settings.showCoordinates && showFile && (
                          <span className="coord-file">{FILES[c]}</span>
                        )}

                        {settings.showMoveHints && destInfo && !destInfo.isCapture && (
                          <div className="hint-dot" />
                        )}
                        {settings.showMoveHints && destInfo && destInfo.isCapture && (
                          <div className="hint-capture" />
                        )}

                        {cell && (
                          <div
                            className={`piece ${cell.player} ${isMovable ? 'movable' : ''} ${
                              isSelected ? 'selected' : ''
                            } ${isGhost ? 'captured-ghost' : ''}`}
                          >
                            {cell.type === 'king' && (
                              <span className="king-crown">
                                <Crown size={18} strokeWidth={2.2} />
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {resultModal && (
                <div className="board-modal-backdrop">
                  <div className="board-modal">
                    <div className="modal-title">{resultModal.title}</div>
                    <div className="modal-reason">{resultModal.reason}</div>

                    {mode === 'bot' && (
                      <div
                        className={`rating-delta ${
                          !ratedThisGame || lastRatingDelta === null
                            ? 'neutral'
                            : lastRatingDelta >= 0
                            ? 'pos'
                            : 'neg'
                        }`}
                      >
                        {ratedThisGame && lastRatingDelta !== null ? (
                          <>
                            <span>
                              {t.ratingLabel}: {ratingProfile.rating}
                            </span>
                            <span>
                              ({lastRatingDelta >= 0 ? `+${lastRatingDelta}` : lastRatingDelta})
                            </span>
                          </>
                        ) : (
                          <span>{t.ratingUnchangedShort}</span>
                        )}
                      </div>
                    )}

                    <div className="modal-actions">
                      <button
                        className="btn-primary"
                        onClick={startGameReview}
                        disabled={analyzing || history.length === 0}
                      >
                        {analyzing && analysisProgress
                          ? `${t.analyzing} (${analysisProgress.done}/${analysisProgress.total})`
                          : t.analyzeGame}
                      </button>
                      <button className="btn-secondary" onClick={() => startNewGame()}>
                        {t.playAgain}
                      </button>
                      {mode === 'bot' && (
                        <button
                          className="btn-secondary"
                          onClick={() =>
                            startNewGame('bot', humanSide === 'white' ? 'black' : 'white')
                          }
                        >
                          {t.switchColor}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {renderPlayerBar(bottomPlayer)}
        </section>

        {/* Right Side Panel */}
        <aside className="side-panel">
          <div className="panel-header">
            <div className="segmented">
              <button
                className={`seg-btn ${mode === 'bot' ? 'active' : ''}`}
                onClick={() => startNewGame('bot', humanSide)}
              >
                {t.modeBot}
              </button>
              <button
                className={`seg-btn ${mode === 'local' ? 'active' : ''}`}
                onClick={() => startNewGame('local', 'white')}
              >
                {t.modeLocal}
              </button>
            </div>

            <div className="segmented">
              <button
                className={`seg-btn ${variant === 'russian' ? 'active' : ''}`}
                onClick={() => startNewGame(mode, humanSide, 'russian')}
              >
                {t.variantRussian}
              </button>
              <button
                className={`seg-btn ${variant === 'american' ? 'active' : ''}`}
                onClick={() => startNewGame(mode, humanSide, 'american')}
              >
                {t.variantAmerican}
              </button>
            </div>

            {mode === 'bot' && (
              <div className="difficulty-row">
                {(['easy', 'medium', 'hard'] as BotDifficulty[]).map((d) => (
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

          {reviewMode && analysis && (
            <div className="review-card">
              <div className="accuracy-row">
                <div className="accuracy-box">
                  <span className="accuracy-label">
                    {t.white} · {t.accuracy}
                  </span>
                  <span className="accuracy-val">{analysis.white.accuracy}%</span>
                </div>
                <div className="accuracy-box">
                  <span className="accuracy-label">
                    {t.black} · {t.accuracy}
                  </span>
                  <span className="accuracy-val">{analysis.black.accuracy}%</span>
                </div>
              </div>

              {activeReviewMove ? (
                <div className="review-move-banner">
                  <div className="review-cls-pill">
                    <span
                      className="review-cls-dot"
                      style={{
                        backgroundColor:
                          CLASSIFICATION_META[activeReviewMove.classification].color,
                      }}
                    >
                      {CLASSIFICATION_META[activeReviewMove.classification].symbol}
                    </span>
                    <span>
                      {activeReviewMove.move.notation} ·{' '}
                      {getClsLabel(activeReviewMove.classification)}
                    </span>
                  </div>
                  {activeReviewMove.bestMove.notation !== activeReviewMove.move.notation && (
                    <span className="review-best-hint">
                      {t.bestMoveWas}: <strong>{activeReviewMove.bestMove.notation}</strong>
                    </span>
                  )}
                </div>
              ) : (
                <div className="review-move-banner">
                  <span className="review-best-hint">{t.reviewStart}</span>
                </div>
              )}

              <div className="cls-summary-grid">
                {(
                  [
                    'brilliant',
                    'great',
                    'best',
                    'inaccuracy',
                    'mistake',
                    'blunder',
                  ] as MoveClassification[]
                ).map((cls) => {
                  const total =
                    analysis.white.counts[cls] + analysis.black.counts[cls];
                  if (total === 0) return null;
                  return (
                    <span key={cls} className="cls-summary-chip">
                      <span
                        style={{
                          color: CLASSIFICATION_META[cls].color,
                          fontWeight: 800,
                        }}
                      >
                        {CLASSIFICATION_META[cls].symbol}
                      </span>
                      <span>
                        {getClsLabel(cls)}: {total}
                      </span>
                    </span>
                  );
                })}
              </div>

              <div className="review-nav-grid">
                <button
                  className="btn-secondary"
                  onClick={() => setReviewPly(-1)}
                  disabled={reviewPly <= -1}
                  title="|<"
                >
                  <ChevronsLeft size={15} />
                </button>
                <button
                  className="btn-secondary"
                  onClick={() => setReviewPly((p) => Math.max(-1, p - 1))}
                  disabled={reviewPly <= -1}
                  title="<"
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  className="btn-secondary"
                  onClick={() =>
                    setReviewPly((p) => Math.min(analysis.moves.length - 1, p + 1))
                  }
                  disabled={reviewPly >= analysis.moves.length - 1}
                  title=">"
                >
                  <ChevronRight size={15} />
                </button>
                <button
                  className="btn-secondary"
                  onClick={() => setReviewPly(analysis.moves.length - 1)}
                  disabled={reviewPly >= analysis.moves.length - 1}
                  title=">|"
                >
                  <ChevronsRight size={15} />
                </button>
              </div>
            </div>
          )}

          <div className="moves-container">
            {movePairs.length === 0 ? (
              <div className="moves-empty">
                <span>{variant === 'russian' ? t.emptyTitle : t.emptyTitleAmerican}</span>
                <span>{t.emptySub}</span>
              </div>
            ) : (
              movePairs.map((pair) => {
                const wCls =
                  reviewMode && analysis ? analysis.moves[pair.wIdx]?.classification : null;
                const bCls =
                  reviewMode && analysis && pair.bIdx < analysis.moves.length
                    ? analysis.moves[pair.bIdx]?.classification
                    : null;

                return (
                  <div key={pair.num} className="move-row">
                    <span className="move-num">{pair.num}.</span>
                    <span
                      className={`move-cell ${
                        !reviewMode && pair.wIdx === history.length - 1 ? 'latest' : ''
                      } ${reviewMode ? 'clickable-move' : ''} ${
                        reviewMode && reviewPly === pair.wIdx ? 'review-active' : ''
                      }`}
                      onClick={() => reviewMode && setReviewPly(pair.wIdx)}
                    >
                      <span>{pair.white}</span>
                      {wCls && (
                        <span
                          className="move-cls-badge"
                          style={{ backgroundColor: CLASSIFICATION_META[wCls].color }}
                        >
                          {CLASSIFICATION_META[wCls].symbol}
                        </span>
                      )}
                    </span>
                    <span
                      className={`move-cell ${
                        !reviewMode && pair.bIdx === history.length - 1 ? 'latest' : ''
                      } ${reviewMode && pair.black ? 'clickable-move' : ''} ${
                        reviewMode && reviewPly === pair.bIdx ? 'review-active' : ''
                      }`}
                      onClick={() => reviewMode && pair.black && setReviewPly(pair.bIdx)}
                    >
                      <span>{pair.black ?? ''}</span>
                      {bCls && (
                        <span
                          className="move-cls-badge"
                          style={{ backgroundColor: CLASSIFICATION_META[bCls].color }}
                        >
                          {CLASSIFICATION_META[bCls].symbol}
                        </span>
                      )}
                    </span>
                  </div>
                );
              })
            )}
            <div ref={movesEndRef} />
          </div>

          <div className="status-strip">
            <span>
              {reviewMode
                ? `${t.reviewStep}: ${reviewPly + 1}/${history.length}`
                : result
                ? getResultText(result).title
                : botThinking
                ? t.botThinking
                : chainMoves
                ? t.continueCapture
                : hasMandatoryCapture
                ? t.mandatoryCapture
                : turn === 'white'
                ? t.whiteTurn
                : t.blackTurn}
            </span>

            <button
              className="status-theme-btn"
              onClick={() => setSettingsOpen(true)}
              title={t.settingsTitle}
            >
              <span
                className="status-theme-swatch"
                style={{ backgroundColor: activeTheme.dark }}
              />
              <span>{t.themes[activeTheme.id] ?? activeTheme.name}</span>
            </button>
          </div>

          <div className="panel-footer">
            {result && !reviewMode ? (
              <button
                className="btn-primary"
                onClick={startGameReview}
                disabled={analyzing || history.length === 0}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <SearchCheck size={17} />
                  {analyzing && analysisProgress
                    ? `${t.analyzing} (${analysisProgress.done}/${analysisProgress.total})`
                    : t.analyzeGame}
                </span>
              </button>
            ) : reviewMode ? (
              <button className="btn-primary" onClick={() => startNewGame()}>
                {t.newGame}
              </button>
            ) : (
              <button className="btn-primary" onClick={() => startNewGame()}>
                {t.newGame}
              </button>
            )}

            <div className="action-grid">
              {reviewMode ? (
                <button
                  className="btn-secondary"
                  style={{ gridColumn: 'span 3' }}
                  onClick={() => setReviewMode(false)}
                >
                  {t.exitAnalysis}
                </button>
              ) : (
                <>
                  <button
                    className="btn-secondary"
                    onClick={handleUndo}
                    disabled={(snapshots.length === 0 && !chainMoves) || botThinking}
                    title={t.undo}
                  >
                    <RotateCcw size={14} />
                    <span>{t.undo}</span>
                  </button>

                  <button
                    className="btn-secondary"
                    onClick={() => {
                      if (!result) {
                        finalizeGame({ winner: 'draw', reason: 'draw_agreement' }, history.length);
                      }
                    }}
                    disabled={Boolean(result) || history.length === 0}
                    title={t.draw}
                  >
                    <Handshake size={14} />
                    <span>{t.draw}</span>
                  </button>

                  <button
                    className="btn-secondary"
                    onClick={() => {
                      if (!result) {
                        const loser = mode === 'bot' ? humanSide : turn;
                        finalizeGame(
                          { winner: opponent(loser), reason: 'resign' },
                          history.length
                        );
                      }
                    }}
                    disabled={Boolean(result) || history.length === 0}
                    title={t.resign}
                  >
                    <Flag size={14} />
                    <span>{t.resign}</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </aside>
      </main>
      )}

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onChange={setSettings}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}

export default App;
