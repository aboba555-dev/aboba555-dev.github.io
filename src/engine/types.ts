export type Player = 'white' | 'black';

export type PieceType = 'man' | 'king';

export type CheckersVariant = 'russian' | 'american';

export interface Piece {
  player: Player;
  type: PieceType;
}

export type Cell = Piece | null;

export type Board = Cell[][]; // 8x8, [row][col], row 0 is top (black side), row 7 is bottom (white side)

export interface Coord {
  row: number;
  col: number;
}

export interface CaptureStep {
  from: Coord;
  to: Coord;
  captured: Coord;
  promoted: boolean;
}

export interface Move {
  from: Coord;
  to: Coord;
  captures: Coord[]; // coordinates of captured pieces in order
  path: Coord[]; // full path of squares visited (including `from` and `to`)
  promoted: boolean;
  notation: string;
}

export type GameMode = 'bot' | 'local';

export type BotDifficulty = 'easy' | 'medium' | 'hard';

export interface GameResult {
  winner: Player | 'draw';
  reason: 'no_pieces' | 'no_moves' | 'resign' | 'draw_agreement' | 'repetition' | 'thirty_moves';
}
