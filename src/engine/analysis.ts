import { applyMove, BOARD_SIZE, createInitialBoard } from './checkers';
import { evaluateAllMoves } from './bot';
import type { Board, CheckersVariant, Move, Player } from './types';
import type { MoveClassification } from '../data/i18n';

export interface AnalyzedMove {
  ply: number;
  player: Player;
  move: Move;
  bestMove: Move;
  classification: MoveClassification;
  cpLoss: number;
  evalWhite: number; // centipawn-like score from White's perspective
  boardAfter: Board;
}

export interface PlayerAccuracy {
  accuracy: number;
  counts: Record<MoveClassification, number>;
}

export interface GameAnalysis {
  moves: AnalyzedMove[];
  white: PlayerAccuracy;
  black: PlayerAccuracy;
}

export const CLASSIFICATION_META: Record<
  MoveClassification,
  { symbol: string; color: string }
> = {
  brilliant: { symbol: '!!', color: '#1baca6' },
  great: { symbol: '!', color: '#5c8bb0' },
  best: { symbol: '★', color: '#81b64c' },
  excellent: { symbol: '✓', color: '#96bc4b' },
  good: { symbol: '○', color: '#a3b389' },
  book: { symbol: '📖', color: '#a88865' },
  inaccuracy: { symbol: '?!', color: '#f0c15c' },
  mistake: { symbol: '?', color: '#e6912c' },
  blunder: { symbol: '??', color: '#ca3431' },
};

function materialBalance(board: Board, perspective: Player): number {
  let score = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = board[r][c];
      if (!cell) continue;
      const val = cell.type === 'king' ? 320 : 100;
      score += cell.player === perspective ? val : -val;
    }
  }
  return score;
}

function emptyCounts(): Record<MoveClassification, number> {
  return {
    brilliant: 0,
    great: 0,
    best: 0,
    excellent: 0,
    good: 0,
    book: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
  };
}

function computeAccuracy(losses: number[]): number {
  if (losses.length === 0) return 100;
  const avgLoss = losses.reduce((a, b) => a + Math.min(b, 500), 0) / losses.length;
  // Smooth chess.com-inspired accuracy curve
  const raw = 103.1668 * Math.exp(-0.0052 * avgLoss) - 3.1669;
  return Math.max(0, Math.min(100, Math.round(raw * 10) / 10));
}

function classifyMove(
  ply: number,
  player: Player,
  boardBefore: Board,
  boardAfter: Board,
  playedMove: Move,
  bestScore: number,
  secondBestScore: number | null,
  playedScore: number
): { classification: MoveClassification; cpLoss: number } {
  let cpLoss: number;
  if (bestScore >= 50000 && playedScore >= 50000) {
    cpLoss = 0;
  } else if (bestScore >= 50000 && playedScore < 50000) {
    cpLoss = 450;
  } else if (bestScore <= -50000 && playedScore <= -50000) {
    cpLoss = 0;
  } else {
    cpLoss = Math.max(0, bestScore - playedScore);
  }

  // Opening book moves (first 4 plies)
  if (ply < 4 && cpLoss <= 40) {
    return { classification: 'book', cpLoss };
  }

  const matBefore = materialBalance(boardBefore, player);
  const matAfter = materialBalance(boardAfter, player);
  const isSacrifice = matAfter < matBefore && bestScore >= 60;
  const isSharpTactic =
    playedMove.captures.length >= 2 &&
    secondBestScore !== null &&
    bestScore - secondBestScore >= 90;

  if (cpLoss <= 10 && (isSacrifice || isSharpTactic)) {
    return { classification: 'brilliant', cpLoss };
  }

  if (cpLoss <= 12 && secondBestScore !== null && bestScore - secondBestScore >= 110) {
    return { classification: 'great', cpLoss };
  }

  if (cpLoss <= 15) return { classification: 'best', cpLoss };
  if (cpLoss <= 45) return { classification: 'excellent', cpLoss };
  if (cpLoss <= 95) return { classification: 'good', cpLoss };
  if (cpLoss <= 180) return { classification: 'inaccuracy', cpLoss };
  if (cpLoss <= 320) return { classification: 'mistake', cpLoss };
  return { classification: 'blunder', cpLoss };
}

export async function analyzeGameAsync(
  history: { move: Move; player: Player }[],
  variant: CheckersVariant = 'russian',
  onProgress?: (done: number, total: number) => void
): Promise<GameAnalysis> {
  let currentBoard = createInitialBoard();
  const analyzed: AnalyzedMove[] = [];

  const whiteCounts = emptyCounts();
  const blackCounts = emptyCounts();
  const whiteLosses: number[] = [];
  const blackLosses: number[] = [];

  for (let i = 0; i < history.length; i++) {
    const { move, player } = history[i];
    // Yield a frame slice between plies so progress updates and UI never freezes
    await new Promise<void>((resolve) => setTimeout(resolve, 4));

    const scoredMoves = evaluateAllMoves(currentBoard, player, 3, variant);
    const bestEntry = scoredMoves[0] ?? { move, score: 0 };
    const secondEntry = scoredMoves[1] ?? null;

    const playedEntry =
      scoredMoves.find((s) => s.move.notation === move.notation) ?? bestEntry;

    const nextBoard = applyMove(currentBoard, move);

    const { classification, cpLoss } = classifyMove(
      i,
      player,
      currentBoard,
      nextBoard,
      move,
      bestEntry.score,
      secondEntry ? secondEntry.score : null,
      playedEntry.score
    );

    const evalWhite = player === 'white' ? playedEntry.score : -playedEntry.score;

    analyzed.push({
      ply: i,
      player,
      move,
      bestMove: bestEntry.move,
      classification,
      cpLoss,
      evalWhite,
      boardAfter: nextBoard,
    });

    if (player === 'white') {
      whiteCounts[classification]++;
      whiteLosses.push(cpLoss);
    } else {
      blackCounts[classification]++;
      blackLosses.push(cpLoss);
    }

    currentBoard = nextBoard;
    onProgress?.(i + 1, history.length);
  }

  return {
    moves: analyzed,
    white: {
      accuracy: computeAccuracy(whiteLosses),
      counts: whiteCounts,
    },
    black: {
      accuracy: computeAccuracy(blackLosses),
      counts: blackCounts,
    },
  };
}
