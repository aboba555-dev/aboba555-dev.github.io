import { useId } from 'react';
import type { Chess2Color, Chess2PieceType } from '../engine/chess2';

interface Chess2PieceSvgProps {
  type: Chess2PieceType;
  color: Chess2Color;
  asleep?: boolean;
}

export function Chess2PieceSvg({ type, color, asleep }: Chess2PieceSvgProps) {
  const uid = useId().replace(/:/g, '');
  const isWhite = color === 'white';

  const gradId = `c2g-${uid}`;
  const darkGradId = `c2dg-${uid}`;

  const stroke = isWhite ? '#1b1714' : '#0b0a09';
  const detail = isWhite ? '#2a241f' : '#e6dfd5';
  const accent = isWhite ? '#c9b89e' : '#4a453f';

  return (
    <div className="chess-piece-svg c2-detailed-piece">
      <svg viewBox="0 0 48 48" width="100%" height="100%">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            {isWhite ? (
              <>
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="55%" stopColor="#efe9df" />
                <stop offset="100%" stopColor="#cfc3b0" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#4a4540" />
                <stop offset="55%" stopColor="#262320" />
                <stop offset="100%" stopColor="#12100f" />
              </>
            )}
          </linearGradient>
          <linearGradient id={darkGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            {isWhite ? (
              <>
                <stop offset="0%" stopColor="#d8ccb8" />
                <stop offset="100%" stopColor="#b09f86" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#1c1917" />
                <stop offset="100%" stopColor="#090807" />
              </>
            )}
          </linearGradient>
        </defs>

        {/* Sun Wheel / Sawblade (24-tooth sunburst gear like photo) */}
        {type === 'wh' && (
          <g>
            {Array.from({ length: 24 }, (_, i) => (
              <polygon
                key={i}
                points="22.8,2 25.2,2 24.6,8 23.4,8"
                fill={`url(#${gradId})`}
                stroke={stroke}
                strokeWidth="0.9"
                transform={`rotate(${i * 15} 24 24)`}
              />
            ))}
            <circle
              cx="24"
              cy="24"
              r="15.5"
              fill={`url(#${gradId})`}
              stroke={stroke}
              strokeWidth="1.6"
            />
            <circle
              cx="24"
              cy="24"
              r="11.5"
              fill={`url(#${darkGradId})`}
              stroke={stroke}
              strokeWidth="1.4"
            />
            <circle
              cx="24"
              cy="24"
              r="7.5"
              fill="none"
              stroke={detail}
              strokeWidth="1"
              opacity="0.55"
            />
          </g>
        )}

        {/* Fortress Wall (bastion square with 4 corner turrets & crenellations) */}
        {type === 'w' && (
          <g>
            <rect
              x="7"
              y="7"
              width="34"
              height="34"
              rx="2"
              fill={`url(#${gradId})`}
              stroke={stroke}
              strokeWidth="1.8"
            />
            {/* Corner bastions */}
            <rect x="4" y="4" width="9" height="9" rx="1.2" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1.5" />
            <rect x="35" y="4" width="9" height="9" rx="1.2" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1.5" />
            <rect x="4" y="35" width="9" height="9" rx="1.2" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1.5" />
            <rect x="35" y="35" width="9" height="9" rx="1.2" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1.5" />
            {/* Side battlements */}
            <rect x="20" y="4.5" width="8" height="4.5" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1.3" />
            <rect x="20" y="39" width="8" height="4.5" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1.3" />
            <rect x="4.5" y="20" width="4.5" height="8" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1.3" />
            <rect x="39" y="20" width="4.5" height="8" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1.3" />
            {/* Recessed inner courtyard */}
            <rect
              x="13"
              y="13"
              width="22"
              height="22"
              rx="1.5"
              fill={`url(#${darkGradId})`}
              stroke={stroke}
              strokeWidth="1.5"
            />
            <rect
              x="15.5"
              y="15.5"
              width="17"
              height="17"
              fill="none"
              stroke={detail}
              strokeWidth="0.9"
              opacity="0.45"
            />
          </g>
        )}

        {/* Double Gatehouse (twin towers + 2 arched doorways like photo) */}
        {type === 'g' && (
          <g>
            <path
              d="M5 42V13h5v4h4v-4h5v5h10v-5h5v4h4v-4h5v29H5z"
              fill={`url(#${gradId})`}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <rect x="4" y="8" width="10" height="5" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1.4" />
            <rect x="34" y="8" width="10" height="5" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1.4" />
            <rect x="17" y="10" width="14" height="6" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1.4" />
            {/* Twin arched gates */}
            <path d="M10 42V28a4.5 4.5 0 0 1 9 0v14z" fill={stroke} />
            <path d="M29 42V28a4.5 4.5 0 0 1 9 0v14z" fill={stroke} />
            <path d="M12 42V29a2.5 2.5 0 0 1 5 0v13z" fill={accent} opacity="0.35" />
            <path d="M31 42V29a2.5 2.5 0 0 1 5 0v13z" fill={accent} opacity="0.35" />
          </g>
        )}

        {/* Crossbow / Ballista on pedestal */}
        {type === 'cb' && (
          <g>
            {/* Pedestal base */}
            <path
              d="M14 42h20l-3-5H17l-3 5z"
              fill={`url(#${gradId})`}
              stroke={stroke}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <rect x="21" y="14" width="6" height="23" rx="1.5" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1.6" />
            {/* Curved bow prod */}
            <path
              d="M6 21c5-9 31-9 36 0"
              fill="none"
              stroke={stroke}
              strokeWidth="4.6"
              strokeLinecap="round"
            />
            <path
              d="M6 21c5-9 31-9 36 0"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            {/* Bowstring */}
            <path d="M7 21l17 9 17-9" fill="none" stroke={detail} strokeWidth="1.4" />
            {/* Bolt tip */}
            <polygon points="24,5 28.5,14 19.5,14" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1.5" />
          </g>
        )}

        {/* Shield Bishop (heavy heater shield with Templar cross) */}
        {type === 'sb' && (
          <g>
            <path
              d="M24 5L39 11v12c0 10.5-6.4 17.5-15 20C15.4 40.5 9 33.5 9 23V11l15-6z"
              fill={`url(#${gradId})`}
              stroke={stroke}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M24 8.5L35.5 13v9.5c0 8.2-4.8 14-11.5 16.5C17.3 36.5 12.5 30.7 12.5 22.5V13L24 8.5z"
              fill="none"
              stroke={accent}
              strokeWidth="1.3"
            />
            {/* Cross */}
            <path
              d="M22 13h4l-.8 7.5 6.8-.8v4l-6.8-.8.8 9.1h-4l.8-9.1-6.8.8v-4l6.8.8z"
              fill={detail}
              stroke={stroke}
              strokeWidth="0.9"
            />
          </g>
        )}

        {/* Unicorn */}
        {type === 'un' && (
          <g>
            <path
              d="M14 42h24v-4H14v4z"
              fill={`url(#${darkGradId})`}
              stroke={stroke}
              strokeWidth="1.6"
            />
            {/* Long spiraled horn */}
            <polygon
              points="15,17 4,5 18,13"
              fill={`url(#${gradId})`}
              stroke={stroke}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M23 11c10 1 16 8 15 27H16c0-8 8.5-6 7-18"
              fill={`url(#${gradId})`}
              stroke={stroke}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path
              d="M25 18c.4 2.5-5 6.5-7 8-2.5 1.8-2.4 3.8-4.4 3.5-.9-.8 1.2-2.6 0-2.6-.8 0-2.2 1-3-3 0-2 5.5-10.5 5.5-10.5l2.5-3.5 3 2.5h2l2-2.5z"
              fill={`url(#${gradId})`}
              stroke={stroke}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <circle cx="16.5" cy="17" r="1.3" fill={detail} />
          </g>
        )}

        {/* Ghost */}
        {type === 'gh' && (
          <g>
            <path
              d="M12 41V20c0-7.5 5.4-13 12-13s12 5.5 12 13v21l-4-3.5-4 3.5-4-3.5-4 3.5-4-3.5z"
              fill={`url(#${gradId})`}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M15 28c1.5 5 1.5 9 1.5 9M33 28c-1.5 5-1.5 9-1.5 9"
              stroke={accent}
              strokeWidth="1.4"
              strokeLinecap="round"
              fill="none"
            />
            <ellipse cx="19.5" cy="19.5" rx="2.3" ry="2.8" fill={detail} />
            <ellipse cx="28.5" cy="19.5" rx="2.3" ry="2.8" fill={detail} />
            <ellipse cx="24" cy="26.5" rx="2.2" ry="3" fill={detail} />
          </g>
        )}

        {/* Cannon */}
        {type === 'cn' && (
          <g>
            {/* Carriage */}
            <path
              d="M12 37h26l-3-6H15z"
              fill={`url(#${darkGradId})`}
              stroke={stroke}
              strokeWidth="1.6"
            />
            {/* Barrel */}
            <path
              d="M10 19l26-6 3 7.5-25 6.5a4 4 0 0 1-4-8z"
              fill={`url(#${gradId})`}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <line x1="22" y1="16" x2="24" y2="24" stroke={stroke} strokeWidth="1.5" />
            <line x1="31" y1="14" x2="33" y2="22" stroke={stroke} strokeWidth="1.5" />
            {/* Wheel */}
            <circle cx="19" cy="34" r="7.5" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1.8" />
            <circle cx="19" cy="34" r="3" fill={`url(#${darkGradId})`} stroke={stroke} strokeWidth="1.3" />
          </g>
        )}

        {/* Zebra (striped knight) */}
        {type === 'zb' && (
          <g>
            <path
              d="M14 42h24v-4H14v4z"
              fill={`url(#${darkGradId})`}
              stroke={stroke}
              strokeWidth="1.6"
            />
            <path
              d="M23 10c10.5 1 16 8 15.5 28H16c0-9 9-6.5 7.5-20"
              fill={`url(#${gradId})`}
              stroke={stroke}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path
              d="M25 18c.4 2.8-5.5 7-8 8.5-3 2-2.8 4-5 3.8-1-.9 1.4-2.8 0-2.8-1 0-3.5 1-3.5-3.8 0-2 5.5-11.5 5.5-11.5l3-4 2.5 2.5h2l2.5-2.5z"
              fill={`url(#${gradId})`}
              stroke={stroke}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            {/* Bold zebra stripes */}
            <path
              d="M25 14l9 2.5M26 19.5l10 3M25 25l11 3M23 30.5l12 3M16 14l4 3M13 19l5 3"
              stroke={detail}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <circle cx="16" cy="15.5" r="1.2" fill={detail} />
          </g>
        )}

        {/* War Elephant */}
        {type === 'el' && (
          <g>
            <path
              d="M14 40V23c0-7.5 5.5-13 13-13 6.5 0 11 4.5 11 11 0 4.5-2.5 8-5.5 9v10h-5.5v-7.5h-7.5V40H14z"
              fill={`url(#${gradId})`}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Trunk */}
            <path
              d="M14 25c-4.5 0-7 3.5-6 8 1 3 4 2.5 4.5.5"
              fill="none"
              stroke={stroke}
              strokeWidth="3.8"
              strokeLinecap="round"
            />
            <path
              d="M14 25c-4.5 0-7 3.5-6 8 1 3 4 2.5 4.5.5"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="2"
              strokeLinecap="round"
            />
            {/* Tusk */}
            <path d="M13 28c-3 1-4.5 3-3.5 4.5" stroke="#fff8e8" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            {/* Ear & saddle */}
            <ellipse cx="26" cy="21" rx="4.5" ry="6" fill={`url(#${darkGradId})`} stroke={stroke} strokeWidth="1.2" />
            <circle cx="18.5" cy="18.5" r="1.4" fill={detail} />
          </g>
        )}

        {/* Wizard */}
        {type === 'wz' && (
          <g>
            <path
              d="M13 41l4-14h14l4 14H13z"
              fill={`url(#${gradId})`}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M10 27l14-4 14 4-4 3H14l-4-3z"
              fill={`url(#${darkGradId})`}
              stroke={stroke}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M24 5l9 19H15L24 5z"
              fill={`url(#${gradId})`}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <circle cx="24" cy="17" r="2.2" fill={detail} />
            <path d="M24 30v8M20 34h8" stroke={detail} strokeWidth="1.6" strokeLinecap="round" />
          </g>
        )}

        {/* Standard Pieces with Shaded Gradients */}
        {type === 'p' && (
          <path
            d="M24 10c-2.5 0-4.5 2-4.5 4.5 0 1 .3 1.9.8 2.6-2 1.2-3.3 3.4-3.3 5.9 0 2.1 1 4 2.5 5.2-3.2 1.2-7.5 5.8-7.5 13.8h24c0-8-4.3-12.6-7.5-13.8 1.5-1.2 2.5-3.1 2.5-5.2 0-2.5-1.3-4.7-3.3-5.9.5-.7.8-1.6.8-2.6 0-2.5-2-4.5-4.5-4.5z"
            fill={`url(#${gradId})`}
            stroke={stroke}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
        )}

        {type === 'r' && (
          <g fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
            <path d="M10 42h28v-3.5H10V42zM13 38.5v-4.5h22v4.5H13zM12 14V8.5h4.5v2.5h5V8.5h5v2.5h5V8.5H36V14" />
            <path d="M36 14l-3.5 3.5h-17L12 14" />
            <path d="M32.5 17.5v13.5h-17V17.5" />
            <path d="M32.5 31l2 3h-21l2-3" />
          </g>
        )}

        {type === 'n' && (
          <g fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
            <path d="M23.5 10c11 1 17 8.5 16.5 31H16c0-9.5 10.5-7 8.5-22" />
            <path d="M25.5 18.5c.4 3-5.8 7.8-8.5 9.5-3.2 2.1-3 4.5-5.2 4.2-1.1-1 1.5-3.2 0-3.2-1 0 .2 1.3-1 2.1-1 0-4.2 1-4.2-4.2 0-2.1 6.3-12.5 6.3-12.5s2-2 2.1-3.7c-.8-1-.5-2.1-.5-3.2 1-1 3.2 2.6 3.2 2.6h2.1s.8-2.1 2.6-3.2c1 0 1 3.2 1 3.2" />
            <circle cx="16" cy="16" r="1.2" fill={detail} stroke="none" />
          </g>
        )}

        {type === 'b' && (
          <g fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
            <path d="M10 39c3.5-1 10.5.5 14-2 3.5 2.5 10.5 1 14 2 0 0 1.7.5 3 2-.7 1-1.7 1-3 .5-3.5-1-10.5.5-14-1-3.5 1.5-10.5 0-14 1-1.4.5-2.4.5-3-.5 1.4-2 3-2 3-2z" />
            <path d="M16 34c2.6 2.6 13.4 2.6 16 0 .5-1.6 0-2.1 0-2.1 0-2.6-2.6-4.2-2.6-4.2 5.8-1.6 6.3-12.2-5.4-16.5-11.7 4.3-11.2 14.9-5.4 16.5 0 0-2.6 1.6-2.6 4.2 0 0-.5.5 0 2.1z" />
            <circle cx="24" cy="8.5" r="2.6" />
            <path d="M18.5 28h11M16 32h16M24 16.5v5.5M21.2 19.2h5.6" stroke={detail} fill="none" />
          </g>
        )}

        {type === 'q' && (
          <g fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
            <circle cx="6.5" cy="13" r="2.5" />
            <circle cx="15" cy="9.5" r="2.5" />
            <circle cx="24" cy="8" r="2.5" />
            <circle cx="33" cy="9.5" r="2.5" />
            <circle cx="41.5" cy="13" r="2.5" />
            <path d="M10 28c9-1.6 22-1.6 28 0l2.2-13-7.4 11.6V12l-5.8 14.2-3-15.7-3 15.7L15.2 12v14.6L7.8 15 10 28z" />
            <path d="M10 28c0 2.1 1.6 2.1 2.6 4.2 1 1.6 1 1 .5 3.7-1.6 1-1.6 2.6-1.6 2.6-1.6 1.6.5 2.6.5 2.6 6.8 1 17.2 1 24 0 0 0 1.6-1 0-2.6 0 0 .5-1.6-1-2.6-.5-2.7-.5-2.1.5-3.7 1-2.1 2.6-2.1 2.6-4.2-9-1.6-19-1.6-28 0z" />
          </g>
        )}

        {type === 'k' && (
          <g fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1.8" strokeLinejoin="round">
            <path d="M24 12.2V6M21.2 8.5h5.6" stroke={stroke} fill="none" />
            <path d="M24 26.5s4.8-8 3.2-11.2c0 0-1-2.6-3.2-2.6s-3.2 2.6-3.2 2.6c-1.6 3.2 3.2 11.2 3.2 11.2" />
            <path d="M12.5 39.5c5.8 3.7 17.2 3.7 23 0v-7.4s9.5-4.8 6.4-11.1c-4.2-6.9-14.3-3.7-17.9 4.2v3.7-3.7c-3.6-7.9-13.7-11.1-17.9-4.2-3.1 6.3 5.4 10.6 5.4 10.6v7.9z" />
            <path d="M12.5 32c5.8-3.2 17.2-3.2 23 0M12.5 35.8c5.8-3.2 17.2-3.2 23 0" stroke={detail} fill="none" />
          </g>
        )}
      </svg>

      {asleep && <span className="sleep-badge">Zz</span>}
    </div>
  );
}
