import type { CSSProperties } from 'react';

export type AnyPieceColor =
  | 'white'
  | 'black'
  | 'red'
  | 'blue'
  | 'yellow'
  | 'green'
  | 'dead';

export type AnyPieceType =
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

interface ChessPieceSvgProps {
  type: AnyPieceType;
  color: AnyPieceColor;
  asleep?: boolean;
  style?: CSSProperties;
}

const COLOR_MAP: Record<AnyPieceColor, { fill: string; stroke: string; detail: string }> = {
  white: { fill: '#f8f7f4', stroke: '#1f1e1c', detail: '#1f1e1c' },
  black: { fill: '#2c2a27', stroke: '#121110', detail: '#e8e6e1' },
  red: { fill: '#d64545', stroke: '#2b0d0d', detail: '#fff2f2' },
  blue: { fill: '#3d7ec7', stroke: '#0c1f36', detail: '#eef6ff' },
  yellow: { fill: '#e5b83b', stroke: '#332404', detail: '#2d2004' },
  green: { fill: '#4f9e59', stroke: '#0e2912', detail: '#f0fff2' },
  dead: { fill: '#6b6a67', stroke: '#3a3937', detail: '#9c9b98' },
};

export function ChessPieceSvg({ type, color, asleep, style }: ChessPieceSvgProps) {
  const pal = COLOR_MAP[color];

  return (
    <div className="chess-piece-svg" style={style}>
      <svg viewBox="0 0 45 45" width="100%" height="100%">
        {type === 'p' && (
          <path
            d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47C28.06 24.84 29 23.03 29 21c0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"
            fill={pal.fill}
            stroke={pal.stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        )}

        {type === 'r' && (
          <g fill={pal.fill} stroke={pal.stroke} strokeWidth="1.7" strokeLinejoin="round">
            <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" />
            <path d="M34 14l-3 3H14l-3-3" />
            <path d="M31 17v12.5H14V17" />
            <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" />
          </g>
        )}

        {type === 'n' && (
          <g fill={pal.fill} stroke={pal.stroke} strokeWidth="1.7" strokeLinejoin="round">
            <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" />
            <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" />
            <circle cx="15" cy="15.5" r="1" fill={pal.detail} stroke="none" />
          </g>
        )}

        {type === 'b' && (
          <g fill={pal.fill} stroke={pal.stroke} strokeWidth="1.7" strokeLinejoin="round">
            <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z" />
            <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" />
            <circle cx="22.5" cy="8" r="2.5" />
            <path d="M17.5 26h10M15 30h15M22.5 15.5v5M20 18h5" stroke={pal.detail} fill="none" />
          </g>
        )}

        {type === 'q' && (
          <g fill={pal.fill} stroke={pal.stroke} strokeWidth="1.7" strokeLinejoin="round">
            <circle cx="6" cy="12" r="2.4" />
            <circle cx="14" cy="9" r="2.4" />
            <circle cx="22.5" cy="8" r="2.4" />
            <circle cx="31" cy="9" r="2.4" />
            <circle cx="39" cy="12" r="2.4" />
            <path d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-13.5V25L7 14l2 12z" />
            <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" />
          </g>
        )}

        {type === 'k' && (
          <g fill={pal.fill} stroke={pal.stroke} strokeWidth="1.7" strokeLinejoin="round">
            <path d="M22.5 11.63V6M20 8h5" stroke={pal.stroke} fill="none" />
            <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" />
            <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" />
            <path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0" stroke={pal.detail} fill="none" />
          </g>
        )}

        {/* Chess 2 Shield Bishop */}
        {type === 'sb' && (
          <g>
            <path
              d="M22.5 6L36 12v10c0 9.5-5.8 15.8-13.5 18C14.8 37.8 9 31.5 9 22V12l13.5-6z"
              fill={pal.fill}
              stroke={pal.stroke}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M22.5 13v16M15.5 21h14"
              stroke={pal.detail}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Chess 2 Fortress Wall */}
        {type === 'w' && (
          <g>
            <rect
              x="7"
              y="7"
              width="31"
              height="31"
              rx="4"
              fill={pal.fill}
              stroke={pal.stroke}
              strokeWidth="2.2"
            />
            <rect
              x="13"
              y="13"
              width="19"
              height="19"
              rx="2"
              fill="none"
              stroke={pal.detail}
              strokeWidth="2"
            />
            <path d="M7 16h6M32 16h6M7 29h6M32 29h6" stroke={pal.stroke} strokeWidth="2" />
          </g>
        )}

        {/* Chess 2 Gatekeeper */}
        {type === 'g' && (
          <g fill={pal.fill} stroke={pal.stroke} strokeWidth="2" strokeLinejoin="round">
            <path d="M8 38V11h6v4h4v-4h9v4h4v-4h6v27H8z" />
            <path
              d="M17 38v-11a5.5 5.5 0 0 1 11 0v11z"
              fill={pal.detail}
              stroke={pal.stroke}
              strokeWidth="1.6"
            />
          </g>
        )}

        {/* Chess 2 Sun Wheel / Sawblade */}
        {type === 'wh' && (
          <g fill={pal.fill} stroke={pal.stroke} strokeWidth="1.8">
            <circle cx="22.5" cy="22.5" r="14" strokeDasharray="3 2.2" />
            <circle cx="22.5" cy="22.5" r="9.5" />
            <circle cx="22.5" cy="22.5" r="4" fill={pal.detail} />
          </g>
        )}

        {/* Chess 2 Crossbow */}
        {type === 'cb' && (
          <g fill="none" stroke={pal.stroke} strokeWidth="2.2" strokeLinecap="round">
            <path d="M9 17c5-6 22-6 27 0" stroke={pal.fill} strokeWidth="3.5" />
            <path d="M9 17c5-6 22-6 27 0" stroke={pal.stroke} strokeWidth="1.8" />
            <path d="M9 17l13.5 9L36 17" stroke={pal.detail} strokeWidth="1.5" />
            <path d="M22.5 9v26" stroke={pal.fill} strokeWidth="4" />
            <path d="M22.5 9v26M18 35h9" stroke={pal.stroke} strokeWidth="2" />
          </g>
        )}

        {/* Chess 2 Unicorn */}
        {type === 'un' && (
          <g fill={pal.fill} stroke={pal.stroke} strokeWidth="1.7" strokeLinejoin="round">
            <path d="M22 12c10 1 15 8 15 27H15c0-8 9-6 7-19" />
            <path d="M24 18c.3 2.5-5 6.5-7 8-2.5 1.8-2.5 3.8-4.5 3.5-.8-.8 1.2-2.6 0-2.6-.8 0-2 1-3-3 0-2 5.5-10.5 5.5-10.5l-4-8.5 7.5 6.5z" />
            <circle cx="15.5" cy="16.5" r="1" fill={pal.detail} stroke="none" />
          </g>
        )}

        {/* Chess 2 Ghost */}
        {type === 'gh' && (
          <g fill={pal.fill} stroke={pal.stroke} strokeWidth="1.8" strokeLinejoin="round">
            <path d="M12 37V20a10.5 10.5 0 0 1 21 0v17l-3.5-3-3.5 3-3.5-3-3.5 3-3.5-3z" />
            <circle cx="19" cy="19" r="1.8" fill={pal.detail} stroke="none" />
            <circle cx="26" cy="19" r="1.8" fill={pal.detail} stroke="none" />
          </g>
        )}

        {/* Chess 2 Cannon */}
        {type === 'cn' && (
          <g fill={pal.fill} stroke={pal.stroke} strokeWidth="1.8" strokeLinejoin="round">
            <path d="M10 21l23-5 2 6-22 6z" />
            <circle cx="17" cy="31" r="6" />
            <circle cx="17" cy="31" r="2" fill={pal.detail} />
            <path d="M24 34h12" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}

        {/* Chess 2 Zebra (striped knight) */}
        {type === 'zb' && (
          <g fill={pal.fill} stroke={pal.stroke} strokeWidth="1.7" strokeLinejoin="round">
            <path d="M22 10c10 1 16 8 15.5 29H15c0-9 9.5-6.5 7.5-21" />
            <path d="M24 18c.4 2.8-5.5 7-8 8.5-3 2-2.8 4-5 3.8-1-.9 1.4-2.8 0-2.8-1 0-3.5 1-3.5-3.8 0-2 5.5-11.5 5.5-11.5l3-4 2.5 2.5h2l2.5-2.5z" />
            <path d="M24 22l7 2M25 27l7 2M24 32l8 2" stroke={pal.detail} strokeWidth="1.8" />
          </g>
        )}

        {/* Chess 2 Elephant */}
        {type === 'el' && (
          <g fill={pal.fill} stroke={pal.stroke} strokeWidth="1.8" strokeLinejoin="round">
            <path d="M13 37V22c0-7 5-12 12-12 6 0 10 4 10 10 0 4-2 7-5 8v9h-5v-7h-7v7h-5z" />
            <path d="M13 24c-4 0-6 3-5 7 1 2 3 2 4 0" fill="none" strokeWidth="2.5" />
            <circle cx="18" cy="18" r="1.2" fill={pal.detail} stroke="none" />
          </g>
        )}

        {/* Chess 2 Wizard */}
        {type === 'wz' && (
          <g fill={pal.fill} stroke={pal.stroke} strokeWidth="1.8" strokeLinejoin="round">
            <path d="M22.5 6l9 18H13.5z" />
            <path d="M10 24h25l-2 4H12z" />
            <path d="M14 28l-2 10h21l-2-10z" />
            <circle cx="22.5" cy="17" r="2" fill={pal.detail} stroke="none" />
          </g>
        )}
      </svg>

      {asleep && <span className="sleep-badge">Zz</span>}
    </div>
  );
}
