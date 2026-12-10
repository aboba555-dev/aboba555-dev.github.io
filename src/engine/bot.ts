import { applyMove, getLegalMoves, opponent, BOARD_SIZE } from './checkers';
import type { Board, BotDifficulty, CheckersVariant, Move, Player } from './types';

function evaluateBoard(
  board: Board,
  perspective: Player,
  variant: CheckersVariant
): number {
  let score = 0;
  const opp = opponent(perspective);
  const kingValue = variant === 'american' ? 185 : 320;

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = board[r][c];
      if (!cell) continue;

      const isSelf = cell.player === perspective;
      const sign = isSelf ? 1 : -1;

      if (cell.type === 'king') {
        const centerBonus = (3.5 - Math.abs(3.5 - r) + (3.5 - Math.abs(3.5 - c))) * 4;
        score += sign * (kingValue + centerBonus);
      } else {
        const advance = cell.player === 'white' ? 7 - r : r;
        const centerBonus = (3.5 - Math.abs(3.5 - c)) * 3;
        const backRankBonus =
          (cell.player === 'white' && r === 7) || (cell.player === 'black' && r === 0) ? 10 : 0;
        score += sign * (100 + advance * 8 + centerBonus + backRankBonus);
      }
    }
  }

  const myMoves = getLegalMoves(board, perspective, variant).length;
  const oppMoves = getLegalMoves(board, opp, variant).length;
  if (myMoves === 0) return -100000;
  if (oppMoves === 0) return 100000;
  score += (myMoves - oppMoves) * 3;

  return score;
}

function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => {
    const scoreA = a.captures.length * 10 + (a.promoted ? 5 : 0);
    const scoreB = b.captures.length * 10 + (b.promoted ? 5 : 0);
    return scoreB - scoreA;
  });
}

function minimax(
  board: Board,
  depth: number,
  alpha: number,
  beta: number,
  maximizingPlayer: boolean,
  currentTurn: Player,
  perspective: Player,
  variant: CheckersVariant
): number {
  const moves = getLegalMoves(board, currentTurn, variant);
  if (moves.length === 0) {
    return currentTurn === perspective ? -100000 - depth : 100000 + depth;
  }
  if (depth === 0) {
    return evaluateBoard(board, perspective, variant);
  }

  const ordered = orderMoves(moves);
  const nextTurn = opponent(currentTurn);

  if (maximizingPlayer) {
    let maxEval = -Infinity;
    for (const move of ordered) {
      const nextBoard = applyMove(board, move);
      const val = minimax(
        nextBoard,
        depth - 1,
        alpha,
        beta,
        false,
        nextTurn,
        perspective,
        variant
      );
      if (val > maxEval) maxEval = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of ordered) {
      const nextBoard = applyMove(board, move);
      const val = minimax(
        nextBoard,
        depth - 1,
        alpha,
        beta,
        true,
        nextTurn,
        perspective,
        variant
      );
      if (val < minEval) minEval = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export function chooseBotMove(
  board: Board,
  botPlayer: Player,
  difficulty: BotDifficulty,
  variant: CheckersVariant = 'russian'
): Move | null {
  const moves = orderMoves(getLegalMoves(board, botPlayer, variant));
  if (moves.length === 0) return null;
  if (moves.length === 1) return moves[0];

  if (difficulty === 'easy') {
    const scored = moves.map((move) => ({
      move,
      score:
        evaluateBoard(applyMove(board, move), botPlayer, variant) +
        (Math.random() * 35 - 17.5),
    }));
    scored.sort((a, b) => b.score - a.score);
    return scored[0].move;
  }

  const depth = difficulty === 'medium' ? 3 : 5;
  const nextTurn = opponent(botPlayer);

  let bestMove = moves[0];
  let bestScore = -Infinity;
  const tiedBest: Move[] = [];

  for (const move of moves) {
    const nextBoard = applyMove(board, move);
    const score = minimax(
      nextBoard,
      depth - 1,
      -Infinity,
      Infinity,
      false,
      nextTurn,
      botPlayer,
      variant
    );
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
      tiedBest.length = 0;
      tiedBest.push(move);
    } else if (score === bestScore) {
      tiedBest.push(move);
    }
  }

  if (tiedBest.length > 1) {
    return tiedBest[Math.floor(Math.random() * tiedBest.length)];
  }
  return bestMove;
}

export function evaluateAllMoves(
  board: Board,
  player: Player,
  depth = 3,
  variant: CheckersVariant = 'russian'
): { move: Move; score: number }[] {
  const moves = orderMoves(getLegalMoves(board, player, variant));
  if (moves.length === 0) return [];
  if (moves.length === 1) {
    return [{ move: moves[0], score: evaluateBoard(applyMove(board, moves[0]), player, variant) }];
  }

  // Keep branching factor bounded so post-game analysis stays instant
  const effectiveDepth = moves.length > 8 ? Math.min(depth, 2) : Math.min(depth, 3);
  const nextTurn = opponent(player);

  const scored = moves.map((move) => {
    const nextBoard = applyMove(board, move);
    const score =
      effectiveDepth <= 1
        ? evaluateBoard(nextBoard, player, variant)
        : minimax(
            nextBoard,
            effectiveDepth - 1,
            -Infinity,
            Infinity,
            false,
            nextTurn,
            player,
            variant
          );
    return { move, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored;
}
