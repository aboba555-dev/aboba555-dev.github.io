export type Chess2Color = 'white' | 'black';

/**
 * Chess 2 (16x16) exact piece roster from the video/photo:
 * - p: Pawn
 * - n: Heavy Knight (Zz 1-turn sleep after leap)
 * - b: Bishop
 * - r: Laser Rook
 * - q: Nova Queen (3x3 blast on capture)
 * - k: King
 * - sb: Shield Bishop (diagonal + 1-step orthogonal bash)
 * - w: Fortress Wall (rows 7 & 8)
 * - g: Gatekeeper (center cols 7-8 of rows 7 & 8)
 * - wh: Sun Wheel / Sawblade (rows 6 & 9, rolls up to 4 squares any dir)
 * - cb: Crossbow (rows 2 & 13, shoots/moves 1-3 squares forward or diag forward)
 * - un: Unicorn (knight + diagonal 2-step)
 * - gh: Ghost (phases through 1 piece, 1-3 squares any dir)
 * - cn: Cannon (jumps over 1 piece to capture on file/rank, or steps 1)
 * - zb: Zebra (extended 3x2 knight leap)
 * - el: Elephant (diagonal 2-square leap, can jump over pieces)
 * - wz: Wizard (1-step orthogonal + 2-square diagonal teleport)
 */
export type Chess2PieceType =
  | 'p'
  | 'n'
  | 'b'
  | 'r'
  | 'q'
  | 'k'
  | 'sb'
  | 'w'
  | 'g'
  | 'wh'
  | 'cb'
  | 'un'
  | 'gh'
  | 'cn'
  | 'zb'
  | 'el'
  | 'wz';

export interface Chess2Piece {
  color: Chess2Color;
  type: Chess2PieceType;
  asleep?: boolean;
}

export type Chess2Board = (Chess2Piece | null)[][]; // 16x16

export interface Coord2 {
  row: number;
  col: number;
}

export interface Chess2Move {
  from: Coord2;
  to: Coord2;
  piece: Chess2PieceType;
  captured?: Chess2PieceType;
  aoeCleared?: Coord2[];
  notation: string;
}

export const CHESS2_ROWS = 16;
export const CHESS2_COLS = 16;

const FILES_16 = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p'];

export function c2SqName(r: number, c: number): string {
  return `${FILES_16[c]}${CHESS2_ROWS - r}`;
}

export function createInitialChess2Board(): Chess2Board {
  const board: Chess2Board = Array.from({ length: CHESS2_ROWS }, () =>
    Array(CHESS2_COLS).fill(null)
  );

  // Row 0 / 15: Royal back rank (16 pieces)
  const backRank: Chess2PieceType[] = [
    'r', 'sb', 'n', 'r', 'b', 'k', 'q', 'q',
    'k', 'k', 'b', 'b', 'r', 'n', 'sb', 'r',
  ];

  // Row 1 / 14: Exotic rank (exact order from photo!)
  const exoticRank: Chess2PieceType[] = [
    'un', 'gh', 'cn', 'wz', 'zb', 'el', 'b', 'wz',
    'b', 'r', 'el', 'zb', 'wz', 'cn', 'gh', 'un',
  ];

  // Row 4 / 11: Vanguard shields, knights, bishops
  const vanguard: (Chess2PieceType | null)[] = [
    'sb', null, null, 'n', null, 'sb', 'b', null,
    null, 'b', 'sb', null, 'n', null, null, 'sb',
  ];

  // Row 5 / 10: Forward pawns
  const forwardPawns = [0, 3, 6, 9, 15];

  // Row 6 / 9: Sun Wheels
  const wheelCols = [0, 3, 6, 9, 12, 15];

  // Row 7 / 8: Walls & Center Gates
  const wallRank: Chess2PieceType[] = [
    'w', 'w', 'w', 'w', 'w', 'w', 'w', 'g',
    'g', 'w', 'w', 'w', 'w', 'w', 'w', 'w',
  ];

  for (let c = 0; c < CHESS2_COLS; c++) {
    // Black (top)
    board[0][c] = { color: 'black', type: backRank[c] };
    board[1][c] = { color: 'black', type: exoticRank[c] };
    board[2][c] = { color: 'black', type: 'cb' };
    board[3][c] = { color: 'black', type: 'p' };
    if (vanguard[c]) board[4][c] = { color: 'black', type: vanguard[c]! };
    board[7][c] = { color: 'black', type: wallRank[c] };

    // White (bottom)
    board[8][c] = { color: 'white', type: wallRank[c] };
    if (vanguard[c]) board[11][c] = { color: 'white', type: vanguard[c]! };
    board[12][c] = { color: 'white', type: 'p' };
    board[13][c] = { color: 'white', type: 'cb' };
    board[14][c] = { color: 'white', type: exoticRank[c] };
    board[15][c] = { color: 'white', type: backRank[c] };
  }

  for (const c of forwardPawns) {
    board[5][c] = { color: 'black', type: 'p' };
    board[10][c] = { color: 'white', type: 'p' };
  }

  for (const c of wheelCols) {
    board[6][c] = { color: 'black', type: 'wh' };
    board[9][c] = { color: 'white', type: 'wh' };
  }

  return board;
}

function inC2(r: number, c: number): boolean {
  return r >= 0 && r < CHESS2_ROWS && c >= 0 && c < CHESS2_COLS;
}

function cloneC2Board(board: Chess2Board): Chess2Board {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function chess2Opp(c: Chess2Color): Chess2Color {
  return c === 'white' ? 'black' : 'white';
}

function addSlideMoves(
  board: Chess2Board,
  from: Coord2,
  type: Chess2PieceType,
  color: Chess2Color,
  dirs: [number, number][],
  maxSteps: number,
  prefix: string,
  moves: Chess2Move[],
  withAoe = false
) {
  const opp = chess2Opp(color);
  for (const [dr, dc] of dirs) {
    for (let step = 1; step <= maxSteps; step++) {
      const nr = from.row + dr * step;
      const nc = from.col + dc * step;
      if (!inC2(nr, nc)) break;
      const target = board[nr][nc];
      if (!target) {
        moves.push({
          from,
          to: { row: nr, col: nc },
          piece: type,
          notation: `${prefix}${c2SqName(nr, nc)}`,
        });
      } else {
        if (target.color === opp) {
          let aoe: Coord2[] | undefined;
          if (withAoe) {
            const list: Coord2[] = [];
            for (let ar = -1; ar <= 1; ar++) {
              for (let ac = -1; ac <= 1; ac++) {
                if (ar === 0 && ac === 0) continue;
                const tr = nr + ar;
                const tc = nc + ac;
                if (inC2(tr, tc)) {
                  const adj = board[tr][tc];
                  if (adj && adj.color === opp && adj.type !== 'k') {
                    list.push({ row: tr, col: tc });
                  }
                }
              }
            }
            if (list.length > 0) aoe = list;
          }
          moves.push({
            from,
            to: { row: nr, col: nc },
            piece: type,
            captured: target.type,
            aoeCleared: aoe,
            notation: `${prefix}x${c2SqName(nr, nc)}${aoe ? '★' : ''}`,
          });
        }
        break;
      }
    }
  }
}

export function getChess2MovesForPiece(board: Chess2Board, from: Coord2): Chess2Move[] {
  const p = board[from.row][from.col];
  if (!p || p.asleep) return [];

  const opp = chess2Opp(p.color);
  const moves: Chess2Move[] = [];
  const { row: r, col: c } = from;
  const forward = p.color === 'white' ? -1 : 1;

  switch (p.type) {
    case 'p': {
      const r1 = r + forward;
      if (inC2(r1, c) && !board[r1][c]) {
        moves.push({ from, to: { row: r1, col: c }, piece: 'p', notation: c2SqName(r1, c) });
        const r2 = r + forward * 2;
        if ((r === 3 || r === 12) && inC2(r2, c) && !board[r2][c]) {
          moves.push({ from, to: { row: r2, col: c }, piece: 'p', notation: c2SqName(r2, c) });
        }
      }
      for (const dc of [-1, 1]) {
        const nc = c + dc;
        if (inC2(r1, nc) && board[r1][nc]?.color === opp) {
          moves.push({
            from,
            to: { row: r1, col: nc },
            piece: 'p',
            captured: board[r1][nc]!.type,
            notation: `${c2SqName(r, c)}x${c2SqName(r1, nc)}`,
          });
        }
      }
      break;
    }
    case 'cb': {
      // Crossbow: shoots/moves 1-3 squares forward or forward-diagonal
      addSlideMoves(
        board,
        from,
        'cb',
        p.color,
        [[forward, 0], [forward, -1], [forward, 1]],
        3,
        'CB',
        moves
      );
      break;
    }
    case 'wh': {
      // Sun Wheel: rolls up to 4 squares in all 8 directions
      addSlideMoves(
        board,
        from,
        'wh',
        p.color,
        [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]],
        4,
        'O',
        moves
      );
      break;
    }
    case 'n': {
      for (const [dr, dc] of [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1],
      ]) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inC2(nr, nc)) continue;
        const target = board[nr][nc];
        if (!target || target.color === opp) {
          moves.push({
            from,
            to: { row: nr, col: nc },
            piece: 'n',
            captured: target?.type,
            notation: `N${target ? 'x' : ''}${c2SqName(nr, nc)}`,
          });
        }
      }
      break;
    }
    case 'zb': {
      // Zebra: 3x2 knight leap
      for (const [dr, dc] of [
        [-3, -2], [-3, 2], [-2, -3], [-2, 3],
        [2, -3], [2, 3], [3, -2], [3, 2],
      ]) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inC2(nr, nc)) continue;
        const target = board[nr][nc];
        if (!target || target.color === opp) {
          moves.push({
            from,
            to: { row: nr, col: nc },
            piece: 'zb',
            captured: target?.type,
            notation: `Z${target ? 'x' : ''}${c2SqName(nr, nc)}`,
          });
        }
      }
      break;
    }
    case 'el': {
      // Elephant: leaps 2 squares diagonally (or 1 step)
      for (const [dr, dc] of [
        [-2, -2], [-2, 2], [2, -2], [2, 2],
        [-1, -1], [-1, 1], [1, -1], [1, 1],
      ]) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inC2(nr, nc)) continue;
        const target = board[nr][nc];
        if (!target || target.color === opp) {
          moves.push({
            from,
            to: { row: nr, col: nc },
            piece: 'el',
            captured: target?.type,
            notation: `E${target ? 'x' : ''}${c2SqName(nr, nc)}`,
          });
        }
      }
      break;
    }
    case 'un': {
      // Unicorn: knight jumps + diagonal slide up to 5
      for (const [dr, dc] of [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1],
      ]) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inC2(nr, nc)) continue;
        const target = board[nr][nc];
        if (!target || target.color === opp) {
          moves.push({
            from,
            to: { row: nr, col: nc },
            piece: 'un',
            captured: target?.type,
            notation: `U${target ? 'x' : ''}${c2SqName(nr, nc)}`,
          });
        }
      }
      addSlideMoves(board, from, 'un', p.color, [[-1, -1], [-1, 1], [1, -1], [1, 1]], 5, 'U', moves);
      break;
    }
    case 'gh': {
      // Ghost: phases through pieces up to 3 squares in all 8 directions
      for (const [dr, dc] of [
        [-1, -1], [-1, 1], [1, -1], [1, 1],
        [-1, 0], [1, 0], [0, -1], [0, 1],
      ]) {
        for (let step = 1; step <= 3; step++) {
          const nr = r + dr * step;
          const nc = c + dc * step;
          if (!inC2(nr, nc)) break;
          const target = board[nr][nc];
          if (!target || target.color === opp) {
            moves.push({
              from,
              to: { row: nr, col: nc },
              piece: 'gh',
              captured: target?.type,
              notation: `Gh${target ? 'x' : ''}${c2SqName(nr, nc)}`,
            });
          }
        }
      }
      break;
    }
    case 'cn': {
      // Cannon: slides orthogonally without capture, jumps over 1 screen piece to capture!
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        let nr = r + dr;
        let nc = c + dc;
        let jumped = false;
        while (inC2(nr, nc)) {
          const target = board[nr][nc];
          if (!jumped) {
            if (!target) {
              moves.push({
                from,
                to: { row: nr, col: nc },
                piece: 'cn',
                notation: `C${c2SqName(nr, nc)}`,
              });
            } else {
              jumped = true;
            }
          } else if (target) {
            if (target.color === opp) {
              moves.push({
                from,
                to: { row: nr, col: nc },
                piece: 'cn',
                captured: target.type,
                notation: `Cx${c2SqName(nr, nc)}`,
              });
            }
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
      break;
    }
    case 'wz': {
      // Wizard: 1-step orthogonal + 2-square diagonal leap
      for (const [dr, dc] of [
        [-1, 0], [1, 0], [0, -1], [0, 1],
        [-2, -2], [-2, 2], [2, -2], [2, 2],
      ]) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inC2(nr, nc)) continue;
        const target = board[nr][nc];
        if (!target || target.color === opp) {
          moves.push({
            from,
            to: { row: nr, col: nc },
            piece: 'wz',
            captured: target?.type,
            notation: `Wz${target ? 'x' : ''}${c2SqName(nr, nc)}`,
          });
        }
      }
      break;
    }
    case 'b': {
      addSlideMoves(board, from, 'b', p.color, [[-1, -1], [-1, 1], [1, -1], [1, 1]], 16, 'B', moves);
      break;
    }
    case 'sb': {
      addSlideMoves(board, from, 'sb', p.color, [[-1, -1], [-1, 1], [1, -1], [1, 1]], 16, 'B+', moves);
      addSlideMoves(board, from, 'sb', p.color, [[-1, 0], [1, 0], [0, -1], [0, 1]], 1, 'B+', moves);
      break;
    }
    case 'r': {
      addSlideMoves(board, from, 'r', p.color, [[-1, 0], [1, 0], [0, -1], [0, 1]], 16, 'R', moves);
      break;
    }
    case 'q': {
      addSlideMoves(
        board,
        from,
        'q',
        p.color,
        [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]],
        16,
        'Q',
        moves,
        true
      );
      break;
    }
    case 'k': {
      addSlideMoves(
        board,
        from,
        'k',
        p.color,
        [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]],
        1,
        'K',
        moves
      );
      break;
    }
    case 'w': {
      addSlideMoves(board, from, 'w', p.color, [[forward, 0], [0, -1], [0, 1]], 1, 'W', moves);
      break;
    }
    case 'g': {
      addSlideMoves(board, from, 'g', p.color, [[-1, 0], [1, 0], [0, -1], [0, 1]], 2, 'G', moves);
      break;
    }
  }

  return moves;
}

export function getAllChess2Moves(board: Chess2Board, color: Chess2Color): Chess2Move[] {
  const all: Chess2Move[] = [];
  for (let r = 0; r < CHESS2_ROWS; r++) {
    for (let c = 0; c < CHESS2_COLS; c++) {
      const p = board[r][c];
      if (p && p.color === color && !p.asleep) {
        all.push(...getChess2MovesForPiece(board, { row: r, col: c }));
      }
    }
  }
  return all;
}

export function applyChess2Move(
  board: Chess2Board,
  move: Chess2Move
): { board: Chess2Board; winner: Chess2Color | null } {
  const next = cloneC2Board(board);
  const moving = next[move.from.row][move.from.col];
  if (!moving) return { board: next, winner: null };

  for (let r = 0; r < CHESS2_ROWS; r++) {
    for (let c = 0; c < CHESS2_COLS; c++) {
      const cell = next[r][c];
      if (cell && cell.color === moving.color && cell.asleep) {
        cell.asleep = false;
      }
    }
  }

  next[move.from.row][move.from.col] = null;

  const promoRow = moving.color === 'white' ? 0 : CHESS2_ROWS - 1;
  const finalType: Chess2PieceType =
    moving.type === 'p' && move.to.row === promoRow ? 'q' : moving.type;

  next[move.to.row][move.to.col] = {
    color: moving.color,
    type: finalType,
    asleep: moving.type === 'n',
  };

  if (move.aoeCleared) {
    for (const ac of move.aoeCleared) {
      next[ac.row][ac.col] = null;
    }
  }

  const opp = chess2Opp(moving.color);
  let oppKings = 0;
  for (let r = 0; r < CHESS2_ROWS; r++) {
    for (let c = 0; c < CHESS2_COLS; c++) {
      const cell = next[r][c];
      if (cell && cell.color === opp && cell.type === 'k') oppKings++;
    }
  }

  return {
    board: next,
    winner: oppKings === 0 ? moving.color : null,
  };
}

const C2_VALUES: Record<Chess2PieceType, number> = {
  w: 60,
  p: 100,
  cb: 180,
  g: 220,
  el: 260,
  wz: 290,
  zb: 320,
  n: 340,
  b: 350,
  sb: 380,
  wh: 420,
  cn: 450,
  gh: 480,
  un: 520,
  r: 550,
  q: 980,
  k: 5000,
};

export function chooseChess2BotMove(
  board: Chess2Board,
  color: Chess2Color
): Chess2Move | null {
  const moves = getAllChess2Moves(board, color);
  if (moves.length === 0) return null;

  let bestScore = -Infinity;
  let bestMove = moves[0];

  for (const m of moves) {
    let score = Math.random() * 25;
    if (m.captured) score += C2_VALUES[m.captured] * 1.3;
    if (m.aoeCleared) score += m.aoeCleared.length * 140;
    if (m.piece === 'q' || m.piece === 'r' || m.piece === 'wh' || m.piece === 'cb') score += 16;
    if (m.piece === 'w') score -= 12;

    const advance = color === 'white' ? CHESS2_ROWS - 1 - m.to.row : m.to.row;
    score += advance * 3;

    if (score > bestScore) {
      bestScore = score;
      bestMove = m;
    }
  }

  return bestMove;
}
