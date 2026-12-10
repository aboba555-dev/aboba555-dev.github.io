export type ChessColor = 'white' | 'black';
export type ChessPieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface ChessPiece {
  color: ChessColor;
  type: ChessPieceType;
}

export type ChessBoard = (ChessPiece | null)[][]; // 8x8

export interface ChessCoord {
  row: number;
  col: number;
}

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface ChessState {
  board: ChessBoard;
  turn: ChessColor;
  castling: CastlingRights;
  enPassant: ChessCoord | null;
  halfMoveClock: number;
}

export interface ChessMove {
  from: ChessCoord;
  to: ChessCoord;
  piece: ChessPieceType;
  captured?: ChessPieceType;
  promotion?: ChessPieceType;
  isCastle?: 'K' | 'Q';
  isEnPassant?: boolean;
  notation: string;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export function chessOpp(c: ChessColor): ChessColor {
  return c === 'white' ? 'black' : 'white';
}

export function createInitialChessState(): ChessState {
  const back: ChessPieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board: ChessBoard = Array.from({ length: 8 }, () => Array(8).fill(null));

  for (let c = 0; c < 8; c++) {
    board[0][c] = { color: 'black', type: back[c] };
    board[1][c] = { color: 'black', type: 'p' };
    board[6][c] = { color: 'white', type: 'p' };
    board[7][c] = { color: 'white', type: back[c] };
  }

  return {
    board,
    turn: 'white',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null,
    halfMoveClock: 0,
  };
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function cloneChessBoard(board: ChessBoard): ChessBoard {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function isSquareAttacked(
  board: ChessBoard,
  row: number,
  col: number,
  byColor: ChessColor
): boolean {
  // Pawns
  const pawnDir = byColor === 'white' ? 1 : -1; // attacker sits at row + pawnDir
  for (const dc of [-1, 1]) {
    const pr = row + pawnDir;
    const pc = col + dc;
    if (inBounds(pr, pc)) {
      const p = board[pr][pc];
      if (p && p.color === byColor && p.type === 'p') return true;
    }
  }

  // Knights
  const knightJumps = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightJumps) {
    const nr = row + dr;
    const nc = col + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  // King
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const kr = row + dr;
      const kc = col + dc;
      if (inBounds(kr, kc)) {
        const p = board[kr][kc];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }

  // Orthogonal (Rook / Queen)
  const ortho = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of ortho) {
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Diagonal (Bishop / Queen)
  const diag = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diag) {
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

export function findKing(board: ChessBoard, color: ChessColor): ChessCoord | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'k') return { row: r, col: c };
    }
  }
  return null;
}

export function isInCheck(board: ChessBoard, color: ChessColor): boolean {
  const k = findKing(board, color);
  if (!k) return false;
  return isSquareAttacked(board, k.row, k.col, chessOpp(color));
}

function squareName(r: number, c: number): string {
  return `${FILES[c]}${8 - r}`;
}

function buildNotation(
  piece: ChessPieceType,
  from: ChessCoord,
  to: ChessCoord,
  captured?: ChessPieceType,
  promotion?: ChessPieceType,
  isCastle?: 'K' | 'Q'
): string {
  if (isCastle === 'K') return 'O-O';
  if (isCastle === 'Q') return 'O-O-O';
  const pPrefix = piece === 'p' ? (captured ? FILES[from.col] : '') : piece.toUpperCase();
  const cap = captured ? 'x' : '';
  const promo = promotion ? `=${promotion.toUpperCase()}` : '';
  return `${pPrefix}${cap}${squareName(to.row, to.col)}${promo}`;
}

function generatePseudoMoves(state: ChessState): ChessMove[] {
  const { board, turn, castling, enPassant } = state;
  const moves: ChessMove[] = [];
  const opp = chessOpp(turn);

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.color !== turn) continue;
      const from = { row: r, col: c };

      if (p.type === 'p') {
        const dir = turn === 'white' ? -1 : 1;
        const startRow = turn === 'white' ? 6 : 1;
        const promoRow = turn === 'white' ? 0 : 7;

        const r1 = r + dir;
        if (inBounds(r1, c) && !board[r1][c]) {
          if (r1 === promoRow) {
            for (const promo of ['q', 'r', 'b', 'n'] as ChessPieceType[]) {
              moves.push({
                from,
                to: { row: r1, col: c },
                piece: 'p',
                promotion: promo,
                notation: buildNotation('p', from, { row: r1, col: c }, undefined, promo),
              });
            }
          } else {
            moves.push({
              from,
              to: { row: r1, col: c },
              piece: 'p',
              notation: buildNotation('p', from, { row: r1, col: c }),
            });
            const r2 = r + dir * 2;
            if (r === startRow && inBounds(r2, c) && !board[r2][c]) {
              moves.push({
                from,
                to: { row: r2, col: c },
                piece: 'p',
                notation: buildNotation('p', from, { row: r2, col: c }),
              });
            }
          }
        }

        for (const dc of [-1, 1]) {
          const nc = c + dc;
          if (!inBounds(r1, nc)) continue;
          const target = board[r1][nc];
          if (target && target.color === opp) {
            if (r1 === promoRow) {
              for (const promo of ['q', 'r', 'b', 'n'] as ChessPieceType[]) {
                moves.push({
                  from,
                  to: { row: r1, col: nc },
                  piece: 'p',
                  captured: target.type,
                  promotion: promo,
                  notation: buildNotation('p', from, { row: r1, col: nc }, target.type, promo),
                });
              }
            } else {
              moves.push({
                from,
                to: { row: r1, col: nc },
                piece: 'p',
                captured: target.type,
                notation: buildNotation('p', from, { row: r1, col: nc }, target.type),
              });
            }
          } else if (enPassant && enPassant.row === r1 && enPassant.col === nc) {
            moves.push({
              from,
              to: { row: r1, col: nc },
              piece: 'p',
              captured: 'p',
              isEnPassant: true,
              notation: buildNotation('p', from, { row: r1, col: nc }, 'p'),
            });
          }
        }
      } else if (p.type === 'n') {
        const jumps = [
          [-2, -1], [-2, 1], [-1, -2], [-1, 2],
          [1, -2], [1, 2], [2, -1], [2, 1],
        ];
        for (const [dr, dc] of jumps) {
          const nr = r + dr;
          const nc = c + dc;
          if (!inBounds(nr, nc)) continue;
          const target = board[nr][nc];
          if (!target || target.color === opp) {
            moves.push({
              from,
              to: { row: nr, col: nc },
              piece: 'n',
              captured: target?.type,
              notation: buildNotation('n', from, { row: nr, col: nc }, target?.type),
            });
          }
        }
      } else if (p.type === 'b' || p.type === 'r' || p.type === 'q') {
        const dirs =
          p.type === 'b'
            ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
            : p.type === 'r'
            ? [[-1, 0], [1, 0], [0, -1], [0, 1]]
            : [
                [-1, -1], [-1, 1], [1, -1], [1, 1],
                [-1, 0], [1, 0], [0, -1], [0, 1],
              ];
        for (const [dr, dc] of dirs) {
          let nr = r + dr;
          let nc = c + dc;
          while (inBounds(nr, nc)) {
            const target = board[nr][nc];
            if (!target) {
              moves.push({
                from,
                to: { row: nr, col: nc },
                piece: p.type,
                notation: buildNotation(p.type, from, { row: nr, col: nc }),
              });
            } else {
              if (target.color === opp) {
                moves.push({
                  from,
                  to: { row: nr, col: nc },
                  piece: p.type,
                  captured: target.type,
                  notation: buildNotation(p.type, from, { row: nr, col: nc }, target.type),
                });
              }
              break;
            }
            nr += dr;
            nc += dc;
          }
        }
      } else if (p.type === 'k') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr;
            const nc = c + dc;
            if (!inBounds(nr, nc)) continue;
            const target = board[nr][nc];
            if (!target || target.color === opp) {
              moves.push({
                from,
                to: { row: nr, col: nc },
                piece: 'k',
                captured: target?.type,
                notation: buildNotation('k', from, { row: nr, col: nc }, target?.type),
              });
            }
          }
        }

        // Castling
        const homeRow = turn === 'white' ? 7 : 0;
        if (r === homeRow && c === 4 && !isSquareAttacked(board, homeRow, 4, opp)) {
          const canK = turn === 'white' ? castling.wK : castling.bK;
          const canQ = turn === 'white' ? castling.wQ : castling.bQ;

          if (
            canK &&
            !board[homeRow][5] &&
            !board[homeRow][6] &&
            board[homeRow][7]?.type === 'r' &&
            board[homeRow][7]?.color === turn &&
            !isSquareAttacked(board, homeRow, 5, opp) &&
            !isSquareAttacked(board, homeRow, 6, opp)
          ) {
            moves.push({
              from,
              to: { row: homeRow, col: 6 },
              piece: 'k',
              isCastle: 'K',
              notation: 'O-O',
            });
          }

          if (
            canQ &&
            !board[homeRow][3] &&
            !board[homeRow][2] &&
            !board[homeRow][1] &&
            board[homeRow][0]?.type === 'r' &&
            board[homeRow][0]?.color === turn &&
            !isSquareAttacked(board, homeRow, 3, opp) &&
            !isSquareAttacked(board, homeRow, 2, opp)
          ) {
            moves.push({
              from,
              to: { row: homeRow, col: 2 },
              piece: 'k',
              isCastle: 'Q',
              notation: 'O-O-O',
            });
          }
        }
      }
    }
  }

  return moves;
}

export function applyChessMove(state: ChessState, move: ChessMove): ChessState {
  const board = cloneChessBoard(state.board);
  const moving = board[move.from.row][move.from.col];
  if (!moving) return state;

  board[move.from.row][move.from.col] = null;

  if (move.isEnPassant) {
    board[move.from.row][move.to.col] = null;
  }

  if (move.isCastle === 'K') {
    const r = move.from.row;
    board[r][5] = board[r][7];
    board[r][7] = null;
  } else if (move.isCastle === 'Q') {
    const r = move.from.row;
    board[r][3] = board[r][0];
    board[r][0] = null;
  }

  board[move.to.row][move.to.col] = {
    color: moving.color,
    type: move.promotion ?? moving.type,
  };

  const castling = { ...state.castling };
  if (moving.type === 'k') {
    if (moving.color === 'white') {
      castling.wK = false;
      castling.wQ = false;
    } else {
      castling.bK = false;
      castling.bQ = false;
    }
  }
  if (move.from.row === 7 && move.from.col === 0) castling.wQ = false;
  if (move.from.row === 7 && move.from.col === 7) castling.wK = false;
  if (move.from.row === 0 && move.from.col === 0) castling.bQ = false;
  if (move.from.row === 0 && move.from.col === 7) castling.bK = false;
  if (move.to.row === 7 && move.to.col === 0) castling.wQ = false;
  if (move.to.row === 7 && move.to.col === 7) castling.wK = false;
  if (move.to.row === 0 && move.to.col === 0) castling.bQ = false;
  if (move.to.row === 0 && move.to.col === 7) castling.bK = false;

  let enPassant: ChessCoord | null = null;
  if (moving.type === 'p' && Math.abs(move.to.row - move.from.row) === 2) {
    enPassant = { row: (move.from.row + move.to.row) / 2, col: move.from.col };
  }

  const halfMoveClock =
    moving.type === 'p' || move.captured ? 0 : state.halfMoveClock + 1;

  return {
    board,
    turn: chessOpp(state.turn),
    castling,
    enPassant,
    halfMoveClock,
  };
}

export function getLegalChessMoves(state: ChessState): ChessMove[] {
  const pseudo = generatePseudoMoves(state);
  return pseudo.filter((m) => {
    const next = applyChessMove(state, m);
    return !isInCheck(next.board, state.turn);
  });
}

const PIECE_VALUES: Record<ChessPieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

function evaluateChessBoard(board: ChessBoard, perspective: ChessColor): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const sign = p.color === perspective ? 1 : -1;
      const center = (3.5 - Math.abs(3.5 - r) + (3.5 - Math.abs(3.5 - c))) * 4;
      const advance =
        p.type === 'p' ? (p.color === 'white' ? (6 - r) * 8 : (r - 1) * 8) : 0;
      score += sign * (PIECE_VALUES[p.type] + center + advance);
    }
  }
  return score;
}

function orderChessMoves(moves: ChessMove[]): ChessMove[] {
  return [...moves].sort((a, b) => {
    const sA = (a.captured ? PIECE_VALUES[a.captured] : 0) + (a.promotion ? 800 : 0);
    const sB = (b.captured ? PIECE_VALUES[b.captured] : 0) + (b.promotion ? 800 : 0);
    return sB - sA;
  });
}

function chessMinimax(
  state: ChessState,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  perspective: ChessColor
): number {
  const moves = getLegalChessMoves(state);
  if (moves.length === 0) {
    if (isInCheck(state.board, state.turn)) {
      return state.turn === perspective ? -100000 - depth : 100000 + depth;
    }
    return 0; // stalemate
  }
  if (depth === 0) {
    return evaluateChessBoard(state.board, perspective);
  }

  const ordered = orderChessMoves(moves);
  if (maximizing) {
    let best = -Infinity;
    for (const m of ordered) {
      const val = chessMinimax(applyChessMove(state, m), depth - 1, alpha, beta, false, perspective);
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of ordered) {
      const val = chessMinimax(applyChessMove(state, m), depth - 1, alpha, beta, true, perspective);
      if (val < best) best = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function chooseChessBotMove(
  state: ChessState,
  difficulty: 'easy' | 'medium' | 'hard'
): ChessMove | null {
  const moves = orderChessMoves(getLegalChessMoves(state));
  if (moves.length === 0) return null;
  if (moves.length === 1) return moves[0];

  if (difficulty === 'easy') {
    const scored = moves.map((m) => ({
      m,
      s: evaluateChessBoard(applyChessMove(state, m).board, state.turn) + (Math.random() * 60 - 30),
    }));
    scored.sort((a, b) => b.s - a.s);
    return scored[0].m;
  }

  const depth = difficulty === 'medium' ? 2 : 3;
  let bestMove = moves[0];
  let bestScore = -Infinity;

  for (const m of moves) {
    const val = chessMinimax(
      applyChessMove(state, m),
      depth - 1,
      -Infinity,
      Infinity,
      false,
      state.turn
    );
    if (val > bestScore) {
      bestScore = val;
      bestMove = m;
    }
  }

  return bestMove;
}

export function chessBoardHash(state: ChessState): string {
  let s = state.turn[0];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      s += p ? `${p.color[0]}${p.type}` : '.';
    }
  }
  return s;
}
