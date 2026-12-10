import type { Board, CheckersVariant, Coord, Move, Piece, PieceType, Player } from './types';

export const BOARD_SIZE = 8;

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export function coordToNotation(c: Coord): string {
  return `${FILES[c.col]}${8 - c.row}`;
}

export function isDarkSquare(row: number, col: number): boolean {
  return (row + col) % 2 === 1;
}

export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function createInitialBoard(): Board {
  const board: Board = Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null)
  );

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (!isDarkSquare(r, c)) continue;
      if (r < 3) {
        board[r][c] = { player: 'black', type: 'man' };
      } else if (r > 4) {
        board[r][c] = { player: 'white', type: 'man' };
      }
    }
  }
  return board;
}

export function opponent(player: Player): Player {
  return player === 'white' ? 'black' : 'white';
}

function isPromotionRow(player: Player, row: number): boolean {
  return player === 'white' ? row === 0 : row === BOARD_SIZE - 1;
}

function sameCoord(a: Coord, b: Coord): boolean {
  return a.row === b.row && a.col === b.col;
}

function hasCoord(list: Coord[], target: Coord): boolean {
  return list.some((c) => c.row === target.row && c.col === target.col);
}

const ALL_DIRS: [number, number][] = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

/**
 * Finds all single-step captures from `pos` given `pieceType`, `player`, `board`,
 * and `capturedSoFar` (pieces already jumped in the current turn cannot be jumped again
 * and remain on board as obstacles until the turn ends).
 */
function findSingleCaptures(
  board: Board,
  pos: Coord,
  player: Player,
  pieceType: PieceType,
  capturedSoFar: Coord[],
  variant: CheckersVariant
): { to: Coord; captured: Coord; promoted: boolean }[] {
  const results: { to: Coord; captured: Coord; promoted: boolean }[] = [];
  const opp = opponent(player);

  if (pieceType === 'man') {
    const forwardDr = player === 'white' ? -1 : 1;
    const dirs: [number, number][] =
      variant === 'american'
        ? [
            [forwardDr, -1],
            [forwardDr, 1],
          ]
        : ALL_DIRS;

    for (const [dr, dc] of dirs) {
      const midR = pos.row + dr;
      const midC = pos.col + dc;
      const landR = pos.row + dr * 2;
      const landC = pos.col + dc * 2;
      if (!inBounds(landR, landC)) continue;

      const midCell = board[midR][midC];
      const landCell = board[landR][landC];

      if (
        midCell &&
        midCell.player === opp &&
        !hasCoord(capturedSoFar, { row: midR, col: midC }) &&
        landCell === null
      ) {
        results.push({
          to: { row: landR, col: landC },
          captured: { row: midR, col: midC },
          promoted: isPromotionRow(player, landR),
        });
      }
    }
  } else if (variant === 'american') {
    // 1-step king capture in all 4 directions
    for (const [dr, dc] of ALL_DIRS) {
      const midR = pos.row + dr;
      const midC = pos.col + dc;
      const landR = pos.row + dr * 2;
      const landC = pos.col + dc * 2;
      if (!inBounds(landR, landC)) continue;

      const midCell = board[midR][midC];
      const landCell = board[landR][landC];

      if (
        midCell &&
        midCell.player === opp &&
        !hasCoord(capturedSoFar, { row: midR, col: midC }) &&
        landCell === null
      ) {
        results.push({
          to: { row: landR, col: landC },
          captured: { row: midR, col: midC },
          promoted: false,
        });
      }
    }
  } else {
    // Russian flying king
    for (const [dr, dc] of ALL_DIRS) {
      let r = pos.row + dr;
      let c = pos.col + dc;
      let enemyPos: Coord | null = null;

      while (inBounds(r, c)) {
        const cell = board[r][c];
        if (cell !== null) {
          if (cell.player === player || hasCoord(capturedSoFar, { row: r, col: c })) {
            break;
          }
          if (enemyPos === null) {
            enemyPos = { row: r, col: c };
          } else {
            break;
          }
        } else if (enemyPos !== null) {
          results.push({
            to: { row: r, col: c },
            captured: enemyPos,
            promoted: false,
          });
        }
        r += dr;
        c += dc;
      }
    }
  }

  return results;
}

/**
 * Recursively expands all full capture sequences starting from `origin`.
 */
function expandCaptures(
  board: Board,
  origin: Coord,
  current: Coord,
  player: Player,
  pieceType: PieceType,
  capturedSoFar: Coord[],
  pathSoFar: Coord[],
  promotedSoFar: boolean,
  variant: CheckersVariant
): Move[] {
  const nextJumps = findSingleCaptures(board, current, player, pieceType, capturedSoFar, variant);

  if (nextJumps.length === 0) {
    if (capturedSoFar.length === 0) return [];
    const notation = pathSoFar.map(coordToNotation).join(':');
    return [
      {
        from: origin,
        to: current,
        captures: capturedSoFar,
        path: pathSoFar,
        promoted: promotedSoFar,
        notation,
      },
    ];
  }

  const allMoves: Move[] = [];

  for (const jump of nextJumps) {
    const nextType: PieceType = pieceType === 'man' && jump.promoted ? 'king' : pieceType;
    const nextCaptured = [...capturedSoFar, jump.captured];
    const nextPath = [...pathSoFar, jump.to];
    const nextPromoted = promotedSoFar || jump.promoted;

    // In American checkers, reaching the king row immediately ends the turn
    if (variant === 'american' && pieceType === 'man' && jump.promoted) {
      allMoves.push({
        from: origin,
        to: jump.to,
        captures: nextCaptured,
        path: nextPath,
        promoted: true,
        notation: nextPath.map(coordToNotation).join(':'),
      });
      continue;
    }

    const nextBoard = cloneBoard(board);
    nextBoard[current.row][current.col] = null;
    nextBoard[jump.to.row][jump.to.col] = { player, type: nextType };

    const continuations = expandCaptures(
      nextBoard,
      origin,
      jump.to,
      player,
      nextType,
      nextCaptured,
      nextPath,
      nextPromoted,
      variant
    );

    allMoves.push(...continuations);
  }

  return allMoves;
}

function getQuietMovesForPiece(
  board: Board,
  pos: Coord,
  piece: Piece,
  variant: CheckersVariant
): Move[] {
  const moves: Move[] = [];

  if (piece.type === 'man') {
    const forwardDr = piece.player === 'white' ? -1 : 1;
    for (const dc of [-1, 1]) {
      const nr = pos.row + forwardDr;
      const nc = pos.col + dc;
      if (inBounds(nr, nc) && board[nr][nc] === null) {
        const to = { row: nr, col: nc };
        moves.push({
          from: pos,
          to,
          captures: [],
          path: [pos, to],
          promoted: isPromotionRow(piece.player, nr),
          notation: `${coordToNotation(pos)}-${coordToNotation(to)}`,
        });
      }
    }
  } else if (variant === 'american') {
    // 1-step king move in all 4 directions
    for (const [dr, dc] of ALL_DIRS) {
      const nr = pos.row + dr;
      const nc = pos.col + dc;
      if (inBounds(nr, nc) && board[nr][nc] === null) {
        const to = { row: nr, col: nc };
        moves.push({
          from: pos,
          to,
          captures: [],
          path: [pos, to],
          promoted: false,
          notation: `${coordToNotation(pos)}-${coordToNotation(to)}`,
        });
      }
    }
  } else {
    // Russian flying king
    for (const [dr, dc] of ALL_DIRS) {
      let nr = pos.row + dr;
      let nc = pos.col + dc;
      while (inBounds(nr, nc) && board[nr][nc] === null) {
        const to = { row: nr, col: nc };
        moves.push({
          from: pos,
          to,
          captures: [],
          path: [pos, to],
          promoted: false,
          notation: `${coordToNotation(pos)}-${coordToNotation(to)}`,
        });
        nr += dr;
        nc += dc;
      }
    }
  }

  return moves;
}

/**
 * Returns all legal moves for `player`.
 * Enforces mandatory capture: if any capture exists, only captures are returned.
 */
export function getLegalMoves(
  board: Board,
  player: Player,
  variant: CheckersVariant = 'russian'
): Move[] {
  const captures: Move[] = [];
  const quietMoves: Move[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = board[r][c];
      if (!cell || cell.player !== player) continue;

      const pos = { row: r, col: c };
      const pieceCaptures = expandCaptures(
        board,
        pos,
        pos,
        player,
        cell.type,
        [],
        [pos],
        false,
        variant
      );

      if (pieceCaptures.length > 0) {
        captures.push(...pieceCaptures);
      } else if (captures.length === 0) {
        quietMoves.push(...getQuietMovesForPiece(board, pos, cell, variant));
      }
    }
  }

  return captures.length > 0 ? captures : quietMoves;
}

/**
 * Applies a complete move to a board and returns a new board.
 */
export function applyMove(board: Board, move: Move): Board {
  const next = cloneBoard(board);
  const movingPiece = next[move.from.row][move.from.col];
  if (!movingPiece) return next;

  next[move.from.row][move.from.col] = null;
  for (const cap of move.captures) {
    next[cap.row][cap.col] = null;
  }

  const finalType: PieceType =
    movingPiece.type === 'king' || move.promoted ? 'king' : 'man';
  next[move.to.row][move.to.col] = {
    player: movingPiece.player,
    type: finalType,
  };

  return next;
}

/**
 * Counts pieces for both players.
 */
export function countPieces(board: Board): {
  white: { men: number; kings: number; total: number };
  black: { men: number; kings: number; total: number };
} {
  const res = {
    white: { men: 0, kings: 0, total: 0 },
    black: { men: 0, kings: 0, total: 0 },
  };

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = board[r][c];
      if (!cell) continue;
      if (cell.type === 'man') res[cell.player].men++;
      else res[cell.player].kings++;
      res[cell.player].total++;
    }
  }
  return res;
}

/**
 * Generates a compact string hash of the board + turn for 3-fold repetition detection.
 */
export function boardHash(board: Board, turn: Player): string {
  let s = turn === 'white' ? 'w:' : 'b:';
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (!isDarkSquare(r, c)) continue;
      const cell = board[r][c];
      if (!cell) s += '.';
      else if (cell.player === 'white') s += cell.type === 'man' ? 'w' : 'W';
      else s += cell.type === 'man' ? 'b' : 'B';
    }
  }
  return s;
}

export function isSameCoord(a: Coord | null, b: Coord | null): boolean {
  if (!a || !b) return false;
  return sameCoord(a, b);
}
