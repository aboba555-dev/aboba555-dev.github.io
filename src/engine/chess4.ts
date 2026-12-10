export type Player4 = 'red' | 'blue' | 'yellow' | 'green';
export type Piece4Type = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface Piece4 {
  player: Player4;
  type: Piece4Type;
  dead?: boolean;
}

export type Board4 = (Piece4 | null)[][]; // 14x14

export interface Coord4 {
  row: number;
  col: number;
}

export interface Move4 {
  from: Coord4;
  to: Coord4;
  piece: Piece4Type;
  captured?: Piece4Type;
  promotion?: Piece4Type;
  notation: string;
}

export interface State4 {
  board: Board4;
  turn: Player4;
  eliminated: Record<Player4, boolean>;
  winner: Player4 | null;
}

export const ORDER_4PC: Player4[] = ['red', 'blue', 'yellow', 'green'];
const FILES_14 = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n'];

export function isValid4PCSquare(r: number, c: number): boolean {
  if (r < 0 || r >= 14 || c < 0 || c >= 14) return false;
  if (r < 3 && c < 3) return false;
  if (r < 3 && c > 10) return false;
  if (r > 10 && c < 3) return false;
  if (r > 10 && c > 10) return false;
  return true;
}

export function sq4Name(r: number, c: number): string {
  return `${FILES_14[c]}${14 - r}`;
}

export function createInitial4PCState(): State4 {
  const board: Board4 = Array.from({ length: 14 }, () => Array(14).fill(null));
  const back: Piece4Type[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const backRev: Piece4Type[] = ['r', 'n', 'b', 'k', 'q', 'b', 'n', 'r'];

  for (let i = 0; i < 8; i++) {
    const idx = 3 + i;
    // Red (bottom)
    board[13][idx] = { player: 'red', type: back[i] };
    board[12][idx] = { player: 'red', type: 'p' };
    // Yellow (top)
    board[0][idx] = { player: 'yellow', type: backRev[i] };
    board[1][idx] = { player: 'yellow', type: 'p' };
    // Blue (left)
    board[idx][0] = { player: 'blue', type: backRev[i] };
    board[idx][1] = { player: 'blue', type: 'p' };
    // Green (right)
    board[idx][13] = { player: 'green', type: back[i] };
    board[idx][12] = { player: 'green', type: 'p' };
  }

  return {
    board,
    turn: 'red',
    eliminated: { red: false, blue: false, yellow: false, green: false },
    winner: null,
  };
}

function clone4Board(board: Board4): Board4 {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function getPawnSpec(player: Player4): {
  dr: number;
  dc: number;
  capDirs: [number, number][];
  isStart: (r: number, c: number) => boolean;
  isPromo: (r: number, c: number) => boolean;
} {
  switch (player) {
    case 'red':
      return {
        dr: -1,
        dc: 0,
        capDirs: [[-1, -1], [-1, 1]],
        isStart: (r) => r === 12,
        isPromo: (r) => r === 5,
      };
    case 'yellow':
      return {
        dr: 1,
        dc: 0,
        capDirs: [[1, -1], [1, 1]],
        isStart: (r) => r === 1,
        isPromo: (r) => r === 8,
      };
    case 'blue':
      return {
        dr: 0,
        dc: 1,
        capDirs: [[-1, 1], [1, 1]],
        isStart: (_r, c) => c === 1,
        isPromo: (_r, c) => c === 8,
      };
    case 'green':
      return {
        dr: 0,
        dc: -1,
        capDirs: [[-1, -1], [1, -1]],
        isStart: (_r, c) => c === 12,
        isPromo: (_r, c) => c === 5,
      };
  }
}

function isSquareAttacked4PC(board: Board4, row: number, col: number, targetPlayer: Player4): boolean {
  // Check if any living enemy attacks (row, col)
  for (const attacker of ORDER_4PC) {
    if (attacker === targetPlayer) continue;
    const spec = getPawnSpec(attacker);
    for (const [cdr, cdc] of spec.capDirs) {
      const pr = row - cdr;
      const pc = col - cdc;
      if (isValid4PCSquare(pr, pc)) {
        const p = board[pr][pc];
        if (p && !p.dead && p.player === attacker && p.type === 'p') return true;
      }
    }
  }

  const knightJumps = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightJumps) {
    const nr = row + dr;
    const nc = col + dc;
    if (isValid4PCSquare(nr, nc)) {
      const p = board[nr][nc];
      if (p && !p.dead && p.player !== targetPlayer && p.type === 'n') return true;
    }
  }

  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = row + dr;
      const nc = col + dc;
      if (isValid4PCSquare(nr, nc)) {
        const p = board[nr][nc];
        if (p && !p.dead && p.player !== targetPlayer && p.type === 'k') return true;
      }
    }
  }

  const ortho = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of ortho) {
    let r = row + dr;
    let c = col + dc;
    while (isValid4PCSquare(r, c)) {
      const p = board[r][c];
      if (p) {
        if (!p.dead && p.player !== targetPlayer && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  const diag = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diag) {
    let r = row + dr;
    let c = col + dc;
    while (isValid4PCSquare(r, c)) {
      const p = board[r][c];
      if (p) {
        if (!p.dead && p.player !== targetPlayer && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

export function isInCheck4PC(board: Board4, player: Player4): boolean {
  for (let r = 0; r < 14; r++) {
    for (let c = 0; c < 14; c++) {
      const p = board[r][c];
      if (p && !p.dead && p.player === player && p.type === 'k') {
        return isSquareAttacked4PC(board, r, c, player);
      }
    }
  }
  return false;
}

function generatePseudo4PCMoves(board: Board4, player: Player4): Move4[] {
  const moves: Move4[] = [];

  for (let r = 0; r < 14; r++) {
    for (let c = 0; c < 14; c++) {
      const p = board[r][c];
      if (!p || p.dead || p.player !== player) continue;
      const from = { row: r, col: c };

      if (p.type === 'p') {
        const spec = getPawnSpec(player);
        const r1 = r + spec.dr;
        const c1 = c + spec.dc;
        if (isValid4PCSquare(r1, c1) && !board[r1][c1]) {
          const promo = spec.isPromo(r1, c1) ? 'q' : undefined;
          moves.push({
            from,
            to: { row: r1, col: c1 },
            piece: 'p',
            promotion: promo,
            notation: `${sq4Name(r1, c1)}${promo ? '=Q' : ''}`,
          });
          const r2 = r + spec.dr * 2;
          const c2 = c + spec.dc * 2;
          if (spec.isStart(r, c) && isValid4PCSquare(r2, c2) && !board[r2][c2]) {
            moves.push({
              from,
              to: { row: r2, col: c2 },
              piece: 'p',
              notation: sq4Name(r2, c2),
            });
          }
        }
        for (const [cdr, cdc] of spec.capDirs) {
          const nr = r + cdr;
          const nc = c + cdc;
          if (!isValid4PCSquare(nr, nc)) continue;
          const target = board[nr][nc];
          if (target && !target.dead && target.player !== player) {
            const promo = spec.isPromo(nr, nc) ? 'q' : undefined;
            moves.push({
              from,
              to: { row: nr, col: nc },
              piece: 'p',
              captured: target.type,
              promotion: promo,
              notation: `${sq4Name(r, c)}x${sq4Name(nr, nc)}${promo ? '=Q' : ''}`,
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
          if (!isValid4PCSquare(nr, nc)) continue;
          const target = board[nr][nc];
          if (!target || (!target.dead && target.player !== player)) {
            moves.push({
              from,
              to: { row: nr, col: nc },
              piece: 'n',
              captured: target?.type,
              notation: `N${target ? 'x' : ''}${sq4Name(nr, nc)}`,
            });
          }
        }
      } else if (p.type === 'k') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr;
            const nc = c + dc;
            if (!isValid4PCSquare(nr, nc)) continue;
            const target = board[nr][nc];
            if (!target || (!target.dead && target.player !== player)) {
              moves.push({
                from,
                to: { row: nr, col: nc },
                piece: 'k',
                captured: target?.type,
                notation: `K${target ? 'x' : ''}${sq4Name(nr, nc)}`,
              });
            }
          }
        }
      } else {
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
          while (isValid4PCSquare(nr, nc)) {
            const target = board[nr][nc];
            if (!target) {
              moves.push({
                from,
                to: { row: nr, col: nc },
                piece: p.type,
                notation: `${p.type.toUpperCase()}${sq4Name(nr, nc)}`,
              });
            } else {
              if (!target.dead && target.player !== player) {
                moves.push({
                  from,
                  to: { row: nr, col: nc },
                  piece: p.type,
                  captured: target.type,
                  notation: `${p.type.toUpperCase()}x${sq4Name(nr, nc)}`,
                });
              }
              break;
            }
            nr += dr;
            nc += dc;
          }
        }
      }
    }
  }

  return moves;
}

export function getLegal4PCMoves(state: State4, player: Player4 = state.turn): Move4[] {
  if (state.eliminated[player] || state.winner) return [];
  const pseudo = generatePseudo4PCMoves(state.board, player);
  return pseudo.filter((m) => {
    const next = clone4Board(state.board);
    const moving = next[m.from.row][m.from.col];
    if (!moving) return false;
    next[m.from.row][m.from.col] = null;
    next[m.to.row][m.to.col] = {
      player,
      type: m.promotion ?? moving.type,
    };
    return !isInCheck4PC(next, player);
  });
}

function nextActivePlayer(eliminated: Record<Player4, boolean>, current: Player4): Player4 {
  const idx = ORDER_4PC.indexOf(current);
  for (let i = 1; i <= 4; i++) {
    const cand = ORDER_4PC[(idx + i) % 4];
    if (!eliminated[cand]) return cand;
  }
  return current;
}

function markPlayerDead(board: Board4, player: Player4): Board4 {
  return board.map((row) =>
    row.map((cell) => (cell && cell.player === player ? { ...cell, dead: true } : cell))
  );
}

export function apply4PCMove(state: State4, move: Move4): State4 {
  let board = clone4Board(state.board);
  const moving = board[move.from.row][move.from.col];
  if (!moving) return state;

  const target = board[move.to.row][move.to.col];
  const eliminated = { ...state.eliminated };

  board[move.from.row][move.from.col] = null;
  board[move.to.row][move.to.col] = {
    player: moving.player,
    type: move.promotion ?? moving.type,
  };

  if (target && target.type === 'k' && !target.dead) {
    eliminated[target.player] = true;
    board = markPlayerDead(board, target.player);
  }

  // Advance turn & eliminate any player with 0 legal moves
  let nextTurn = nextActivePlayer(eliminated, state.turn);
  for (let i = 0; i < 4; i++) {
    const aliveCount = ORDER_4PC.filter((p) => !eliminated[p]).length;
    if (aliveCount <= 1) {
      const winner = ORDER_4PC.find((p) => !eliminated[p]) ?? null;
      return { board, turn: nextTurn, eliminated, winner };
    }
    const testState: State4 = { board, turn: nextTurn, eliminated, winner: null };
    if (getLegal4PCMoves(testState, nextTurn).length === 0) {
      eliminated[nextTurn] = true;
      board = markPlayerDead(board, nextTurn);
      nextTurn = nextActivePlayer(eliminated, nextTurn);
    } else {
      break;
    }
  }

  const alive = ORDER_4PC.filter((p) => !eliminated[p]);
  const winner = alive.length === 1 ? alive[0] : null;
  return { board, turn: nextTurn, eliminated, winner };
}

const VAL4: Record<Piece4Type, number> = {
  p: 100,
  n: 300,
  b: 320,
  r: 500,
  q: 900,
  k: 10000,
};

export function choose4PCBotMove(state: State4): Move4 | null {
  const moves = getLegal4PCMoves(state, state.turn);
  if (moves.length === 0) return null;

  let bestScore = -Infinity;
  let bestMove = moves[0];

  for (const m of moves) {
    let score = Math.random() * 18;
    if (m.captured) score += VAL4[m.captured] * 1.1;
    if (m.promotion) score += 750;
    // Prefer central squares (5..8)
    const dist = Math.abs(6.5 - m.to.row) + Math.abs(6.5 - m.to.col);
    score += (13 - dist) * 4;

    // Slight penalty if landing on an attacked square
    const next = clone4Board(state.board);
    next[m.from.row][m.from.col] = null;
    next[m.to.row][m.to.col] = { player: state.turn, type: m.promotion ?? m.piece };
    if (isSquareAttacked4PC(next, m.to.row, m.to.col, state.turn)) {
      score -= VAL4[m.piece] * 0.7;
    }

    if (score > bestScore) {
      bestScore = score;
      bestMove = m;
    }
  }

  return bestMove;
}
