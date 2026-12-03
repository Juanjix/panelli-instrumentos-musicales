import type { ArtKind, ArtView, FinishPalette } from "@/domain/types";

/**
 * Temporary product illustrations.
 *
 * Vector drawings generated in code (owned asset, no external source).
 * They stand in for product photography until owned or authorised photos
 * are available; see src/data/mock/asset-manifest.ts.
 * They are schematic: they communicate the instrument type and finish
 * colour, not the exact appearance of the branded model.
 */

const INK = "#161614";
const METAL = "#B9B6AE";
const MAPLE = "#E6CA94";
const ROSEWOOD = "#3A2318";
const CREAM = "#EEE6D2";

type Box = { x: number; y: number; w: number; h: number };
const box4x5 = (cx: number, cy: number, h: number): Box => ({
  x: cx - (h * 0.8) / 2,
  y: cy - h / 2,
  w: h * 0.8,
  h,
});

interface Props {
  art: ArtKind;
  view: ArtView;
  palette: FinishPalette;
  id: string;
  label: string;
  className?: string;
  /** Rotation for editorial compositions (degrees). */
  rotate?: number;
  decorative?: boolean;
  /** "tight" crops the viewBox to the instrument itself (guitars and basses). */
  fit?: "frame" | "tight";
}

const TIGHT: Partial<Record<ArtKind, Box>> = {};

export function InstrumentArt({ art, view, palette, id, label, className, rotate, decorative, fit = "frame" }: Props) {
  const spec = ART[art];
  const vb = (fit === "tight" && view === "full" && TIGHT[art]) || spec.views[view] || spec.views.full;
  const gid = `g-${id}`.replace(/[^a-zA-Z0-9-]/g, "");
  const fill = palette.secondary ? `url(#${gid})` : palette.primary;
  return (
    <svg
      viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
      className={`art ${className ?? ""}`}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? true : undefined}
      preserveAspectRatio="xMidYMid meet"
      fill="none"
      stroke={INK}
      strokeWidth={1.2}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <radialGradient id={gid} cx="50%" cy="58%" r="62%">
          <stop offset="0" stopColor={palette.secondary ?? palette.primary} />
          <stop offset="0.5" stopColor={palette.secondary ?? palette.primary} />
          <stop offset="1" stopColor={palette.primary} />
        </radialGradient>
      </defs>
      <g transform={rotate ? `rotate(${rotate} ${vb.x + vb.w / 2} ${vb.y + vb.h / 2})` : undefined}>
        {spec.draw({ fill, palette })}
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Shared guitar parts                                                 */
/* ------------------------------------------------------------------ */

function frets(nut: number, bridge: number, count: number, x: number, w: number, board: string) {
  const L = bridge - nut;
  const ys = Array.from({ length: count }, (_, i) => nut + L * (1 - 2 ** (-(i + 1) / 12)));
  const dots = [3, 5, 7, 9, 15, 17, 19, 21].filter((n) => n <= count);
  const mid = (n: number) => ((ys[n - 2] ?? nut) + (ys[n - 1] ?? nut)) / 2;
  const dotColor = board === ROSEWOOD ? CREAM : INK;
  return (
    <g>
      {ys.map((y, i) => (
        <line key={i} x1={x} x2={x + w} y1={y} y2={y} strokeWidth={0.6} stroke={board === ROSEWOOD ? "#9C8F7A" : "#8A7A5C"} />
      ))}
      {dots.map((n) => (
        <circle key={n} cx={x + w / 2} cy={mid(n)} r={1.3} fill={dotColor} stroke="none" />
      ))}
      {count >= 12 && (
        <>
          <circle cx={x + w / 2 - 2.2} cy={mid(12)} r={1.2} fill={dotColor} stroke="none" />
          <circle cx={x + w / 2 + 2.2} cy={mid(12)} r={1.2} fill={dotColor} stroke="none" />
        </>
      )}
    </g>
  );
}

function strings(n: number, nutY: number, bridgeY: number, nutW: number, bridgeW: number, cx = 60) {
  return (
    <g stroke="#7C786E" strokeWidth={0.4}>
      {Array.from({ length: n }, (_, i) => {
        const t = n === 1 ? 0.5 : i / (n - 1);
        return (
          <line
            key={i}
            x1={cx - nutW / 2 + nutW * t}
            x2={cx - bridgeW / 2 + bridgeW * t}
            y1={nutY}
            y2={bridgeY}
          />
        );
      })}
    </g>
  );
}

const tuners = (xs: readonly number[], ys: readonly number[], r = 2.4) =>
  xs.flatMap((x) => ys.map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={METAL} />));

interface Draw {
  fill: string;
  palette: FinishPalette;
}

interface ArtSpec {
  views: Record<"full", Box> & Partial<Record<ArtView, Box>>;
  draw: (d: Draw) => React.ReactNode;
}

const GUITAR_VIEWS = {
  full: box4x5(60, 178, 360),
  detail: box4x5(60, 278, 150),
  head: box4x5(60, 52, 100),
};
const BASS_VIEWS = {
  full: box4x5(60, 198, 400),
  detail: box4x5(60, 316, 160),
  head: box4x5(60, 48, 100),
};
const OBJECT = { full: { x: 0, y: 0, w: 240, h: 300 } };

/* ------------------------------------------------------------------ */
/* Drawings                                                            */
/* ------------------------------------------------------------------ */

const ART: Record<ArtKind, ArtSpec> = {
  offset: {
    views: GUITAR_VIEWS,
    draw: ({ fill, palette }) => (
      <>
        <path d="M56 62 L56 22 C56 12 62 6 70 8 C77 10 77 18 73 22 C70 26 74 31 72 37 L66 62 Z" fill={MAPLE} />
        {tuners([52.5], [16, 23, 30, 37, 44, 51])}
        <path d="M60 214 C52 214 46 206 44 196 C42 186 36 176 28 182 C18 190 14 210 18 228 C22 244 14 256 12 274 C8 304 26 346 60 348 C94 346 112 310 108 282 C106 264 98 254 102 238 C106 222 108 202 98 192 C92 186 86 190 84 198 C80 208 70 214 60 214 Z" fill={fill} />
        <path d="M50 222 C44 236 38 250 38 266 C38 286 48 300 62 304 L80 312 C88 302 90 290 88 278 C86 264 82 250 78 236 L70 222 Z" fill={palette.trim ?? CREAM} />
        <rect x="55" y="60" width="10" height="172" fill={MAPLE} />
        {frets(62, 304, 22, 55, 10, MAPLE)}
        <rect x="52" y="234" width="16" height="6" rx="3" fill={CREAM} />
        <rect x="52" y="254" width="16" height="6" rx="3" fill={CREAM} />
        <rect x="51" y="276" width="18" height="6" rx="3" fill={CREAM} transform="rotate(-8 60 279)" />
        <rect x="47" y="298" width="26" height="9" fill={METAL} />
        <circle cx="80" cy="290" r="4" fill={CREAM} />
        <circle cx="85" cy="302" r="4" fill={CREAM} />
        <circle cx="84" cy="314" r="4" fill={CREAM} />
        {strings(6, 62, 302, 7, 12)}
      </>
    ),
  },
  singlecut: {
    views: GUITAR_VIEWS,
    draw: ({ fill, palette }) => (
      <>
        <path d="M54 62 L52 22 C52 13 56 9 60 11 C64 9 68 13 68 22 L66 62 Z" fill={INK} />
        {tuners([48.5, 71.5], [24, 37, 50], 2.6)}
        <path d="M54 212 C44 206 30 200 20 210 C10 222 16 242 20 256 C24 268 12 282 14 300 C16 326 36 346 60 346 C86 346 106 326 106 300 C106 282 96 270 100 256 C104 242 106 222 98 210 C94 204 86 202 82 210 C78 218 72 226 66 226 L66 212 Z" fill={fill} stroke={CREAM} strokeWidth={1.6} />
        <path d="M54 212 C44 206 30 200 20 210 C10 222 16 242 20 256 C24 268 12 282 14 300 C16 326 36 346 60 346 C86 346 106 326 106 300 C106 282 96 270 100 256 C104 242 106 222 98 210 C94 204 86 202 82 210 C78 218 72 226 66 226 L66 212 Z" />
        <path d="M68 230 C80 234 88 250 86 270 L72 262 Z" fill={palette.trim ?? CREAM} />
        <rect x="55" y="60" width="10" height="168" fill={ROSEWOOD} />
        {frets(62, 300, 22, 55, 10, ROSEWOOD)}
        <rect x="49" y="236" width="22" height="13" rx="1.5" fill={CREAM} />
        <rect x="49" y="270" width="22" height="13" rx="1.5" fill={CREAM} />
        <rect x="47" y="292" width="26" height="4" fill={METAL} />
        <rect x="45" y="306" width="30" height="5" rx="2" fill={METAL} />
        {[
          [80, 302],
          [92, 312],
          [78, 322],
          [90, 332],
        ].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="4.2" fill="#D9C38D" />
        ))}
        {strings(6, 62, 308, 7, 12)}
      </>
    ),
  },
  tele: {
    views: GUITAR_VIEWS,
    draw: ({ fill, palette }) => (
      <>
        <path d="M56 62 L56 20 C56 12 64 8 70 12 C74 16 72 22 70 26 L66 62 Z" fill={MAPLE} />
        {tuners([52.5], [16, 23, 30, 37, 44, 51])}
        <path d="M60 214 C48 214 38 206 30 204 C16 202 12 218 14 236 C16 250 22 258 18 274 C12 296 16 324 34 338 C46 348 76 348 88 338 C104 324 108 296 102 274 C98 258 104 250 106 236 L106 222 C104 214 96 212 92 216 C88 220 86 230 76 232 L70 214 Z" fill={fill} />
        <path d="M44 214 C36 236 34 262 44 280 L56 280 L64 232 L70 214 Z" fill={palette.trim ?? INK} />
        <rect x="55" y="60" width="10" height="172" fill={MAPLE} />
        {frets(62, 306, 21, 55, 10, MAPLE)}
        <rect x="52" y="240" width="16" height="10" rx="2" fill="#CFCBC1" />
        <rect x="45" y="288" width="30" height="24" rx="2" fill={METAL} />
        <rect x="51" y="292" width="18" height="6" rx="3" fill={INK} transform="rotate(-6 60 295)" />
        <rect x="82" y="286" width="10" height="38" rx="3" fill={METAL} transform="rotate(-14 87 305)" />
        <circle cx="86" cy="300" r="3" fill={INK} />
        <circle cx="89" cy="314" r="3" fill={INK} />
        {strings(6, 62, 308, 7, 12)}
      </>
    ),
  },
  doublecut: {
    views: GUITAR_VIEWS,
    draw: ({ fill }) => (
      <>
        <path d="M54 62 L52 22 C52 13 56 9 60 11 C64 9 68 13 68 22 L66 62 Z" fill={INK} />
        {tuners([48.5, 71.5], [24, 37, 50], 2.6)}
        <path d="M60 220 C52 220 48 212 46 202 C44 192 38 186 32 192 C26 200 26 216 24 232 C22 248 16 262 18 282 C22 316 38 344 60 346 C82 344 98 316 102 282 C104 262 98 248 96 232 C94 216 94 200 88 192 C82 186 76 192 74 202 C72 212 68 220 60 220 Z" fill={fill} />
        <path d="M46 236 C40 250 40 266 48 272 L72 272 C80 266 80 250 74 236 Z" fill={INK} />
        <rect x="55" y="60" width="10" height="186" fill={ROSEWOOD} />
        {frets(62, 304, 22, 55, 10, ROSEWOOD)}
        <rect x="49" y="248" width="22" height="13" rx="1.5" fill={INK} stroke="#555" />
        <rect x="49" y="276" width="22" height="13" rx="1.5" fill={INK} stroke="#555" />
        <rect x="47" y="296" width="26" height="4" fill={METAL} />
        <rect x="45" y="308" width="30" height="5" rx="2" fill={METAL} />
        {[
          [80, 300],
          [90, 310],
          [78, 320],
          [88, 330],
        ].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="4" fill="#D9C38D" />
        ))}
        {strings(6, 62, 310, 7, 12)}
      </>
    ),
  },
  dreadnought: {
    views: { ...GUITAR_VIEWS, detail: box4x5(60, 272, 150) },
    draw: ({ fill, palette }) => (
      <>
        <path d="M54 60 L52 16 C52 10 68 10 68 16 L66 60 Z" fill={ROSEWOOD} />
        {tuners([48.5, 71.5], [22, 34, 46], 2.6)}
        <path d="M60 196 C42 196 26 202 24 222 C22 238 30 248 26 260 C20 276 12 296 18 318 C24 340 44 350 60 350 C76 350 96 340 102 318 C108 296 100 276 94 260 C90 248 98 238 96 222 C94 202 78 196 60 196 Z" fill={fill} />
        <rect x="55" y="58" width="10" height="176" fill={ROSEWOOD} />
        {frets(60, 312, 20, 55, 10, ROSEWOOD)}
        <circle cx="60" cy="250" r="17" fill="none" strokeWidth={0.6} />
        <circle cx="60" cy="250" r="13" fill="#1A120C" />
        <path d="M72 258 C82 254 92 264 90 278 C88 288 78 290 72 282 Z" fill={palette.trim ?? INK} />
        <rect x="44" y="306" width="32" height="8" rx="3" fill={ROSEWOOD} />
        <line x1="49" x2="71" y1="309" y2="309" stroke={CREAM} strokeWidth={1} />
        {strings(6, 60, 309, 8, 14)}
      </>
    ),
  },
  roundshoulder: {
    views: { ...GUITAR_VIEWS, detail: box4x5(60, 272, 150) },
    draw: ({ fill, palette }) => (
      <>
        <path d="M54 60 L52 16 C52 10 68 10 68 16 L66 60 Z" fill={INK} />
        {tuners([48.5, 71.5], [22, 34, 46], 2.6)}
        <path d="M60 196 C48 196 36 200 30 210 C22 226 30 244 26 258 C20 276 12 296 18 318 C24 340 44 350 60 350 C76 350 96 340 102 318 C108 296 100 276 94 258 C90 244 98 226 90 210 C84 200 72 196 60 196 Z" fill={fill} stroke={CREAM} strokeWidth={1.4} />
        <path d="M60 196 C48 196 36 200 30 210 C22 226 30 244 26 258 C20 276 12 296 18 318 C24 340 44 350 60 350 C76 350 96 340 102 318 C108 296 100 276 94 258 C90 244 98 226 90 210 C84 200 72 196 60 196 Z" />
        <rect x="55" y="58" width="10" height="176" fill={ROSEWOOD} />
        {frets(60, 312, 20, 55, 10, ROSEWOOD)}
        <circle cx="60" cy="250" r="17" fill="none" strokeWidth={0.6} />
        <circle cx="60" cy="250" r="13" fill="#1A120C" />
        <path d="M72 256 C84 250 94 262 92 278 C90 290 78 292 72 284 Z" fill={palette.trim ?? INK} />
        <rect x="44" y="306" width="32" height="8" rx="3" fill={ROSEWOOD} />
        <line x1="49" x2="71" y1="309" y2="309" stroke={CREAM} strokeWidth={1} />
        {strings(6, 60, 309, 8, 14)}
      </>
    ),
  },
  classical: {
    views: { ...GUITAR_VIEWS, detail: box4x5(60, 274, 150) },
    draw: ({ fill, palette }) => (
      <>
        <rect x="51" y="14" width="18" height="48" rx="2" fill={palette.trim ?? ROSEWOOD} />
        <rect x="54.5" y="20" width="3.5" height="34" rx="1.5" fill="#1A120C" />
        <rect x="62" y="20" width="3.5" height="34" rx="1.5" fill="#1A120C" />
        {tuners([47.5, 72.5], [26, 37, 48], 2.2)}
        <path d="M60 204 C44 204 32 210 30 226 C28 242 36 250 32 262 C24 280 18 300 24 320 C30 340 46 348 60 348 C74 348 90 340 96 320 C102 300 96 280 88 262 C84 250 92 242 90 226 C88 210 76 204 60 204 Z" fill={fill} />
        <rect x="54" y="60" width="12" height="160" fill={ROSEWOOD} />
        {frets(62, 316, 19, 54, 12, ROSEWOOD)}
        <circle cx="60" cy="254" r="16" fill="none" strokeWidth={2} stroke="#5A3A22" />
        <circle cx="60" cy="254" r="12" fill="#1A120C" />
        <rect x="44" y="308" width="32" height="9" rx="2" fill={palette.trim ?? ROSEWOOD} />
        {strings(6, 62, 312, 9, 16)}
      </>
    ),
  },
  "bass-p": {
    views: BASS_VIEWS,
    draw: ({ fill, palette }) => (
      <>
        <path d="M55 58 L54 18 C54 8 62 2 72 6 C78 10 76 18 72 22 C70 30 74 36 72 44 L66 58 Z" fill={MAPLE} />
        {tuners([49.5], [14, 26, 38, 50], 3.2)}
        <path d="M60 250 C52 250 46 242 44 232 C42 222 36 212 28 218 C16 228 12 248 16 266 C20 282 12 294 10 312 C6 344 26 390 60 392 C96 390 114 350 110 320 C108 302 100 292 104 276 C108 260 110 238 100 228 C94 222 88 226 86 234 C82 244 70 250 60 250 Z" fill={fill} />
        <path d="M44 248 C36 268 28 282 30 302 C32 322 46 336 62 338 L84 346 C92 332 96 316 94 300 C92 282 90 266 86 250 L76 248 Z" fill={palette.trim ?? CREAM} />
        <rect x="54" y="56" width="12" height="214" fill={ROSEWOOD} />
        {frets(58, 356, 20, 54, 12, ROSEWOOD)}
        <rect x="47" y="290" width="13" height="8" rx="3" fill={INK} />
        <rect x="60" y="300" width="13" height="8" rx="3" fill={INK} />
        <rect x="46" y="350" width="28" height="10" fill={METAL} />
        <circle cx="86" cy="342" r="4.5" fill={METAL} />
        <circle cx="90" cy="356" r="4.5" fill={METAL} />
        {strings(4, 58, 354, 8, 14)}
      </>
    ),
  },
  "bass-j": {
    views: BASS_VIEWS,
    draw: ({ fill, palette }) => (
      <>
        <path d="M55 58 L54 18 C54 8 62 2 72 6 C78 10 76 18 72 22 C70 30 74 36 72 44 L66 58 Z" fill={MAPLE} />
        {tuners([49.5], [14, 26, 38, 50], 3.2)}
        <path d="M60 252 C52 252 46 242 44 230 C42 218 34 210 26 218 C14 230 14 252 18 268 C22 284 10 296 10 316 C10 350 30 390 60 392 C94 390 112 352 110 322 C108 302 98 292 102 276 C106 258 108 236 98 226 C92 220 86 224 84 234 C80 246 70 252 60 252 Z" fill={fill} />
        <path d="M44 250 C38 266 32 280 34 296 L56 300 L62 262 L70 250 Z" fill={palette.trim ?? CREAM} />
        <rect x="54" y="56" width="12" height="214" fill={ROSEWOOD} />
        {frets(58, 356, 20, 54, 12, ROSEWOOD)}
        <rect x="50" y="300" width="20" height="6" rx="3" fill={INK} />
        <rect x="50" y="328" width="20" height="6" rx="3" fill={INK} transform="rotate(-6 60 331)" />
        <rect x="46" y="350" width="28" height="10" fill={METAL} />
        <rect x="80" y="318" width="10" height="44" rx="4" fill={METAL} transform="rotate(-24 85 340)" />
        {strings(4, 58, 354, 8, 14)}
      </>
    ),
  },
  "bass-sr": {
    views: BASS_VIEWS,
    draw: ({ fill }) => (
      <>
        <path d="M54 58 L52 14 C52 6 68 6 68 14 L66 58 Z" fill={INK} />
        {tuners([47.5, 72.5], [22, 40], 3.2)}
        <path d="M60 252 C50 252 44 244 40 234 C36 222 26 214 20 224 C12 240 16 262 18 278 C20 294 10 306 12 326 C14 360 36 390 62 390 C90 390 110 360 108 328 C106 306 98 296 102 280 C106 262 108 240 100 228 C94 220 86 224 84 234 C80 246 70 252 60 252 Z" fill={fill} />
        <rect x="54" y="56" width="12" height="214" fill={ROSEWOOD} />
        {frets(58, 356, 24, 54, 12, ROSEWOOD)}
        <rect x="49" y="296" width="22" height="11" rx="2" fill={INK} />
        <rect x="49" y="322" width="22" height="11" rx="2" fill={INK} />
        <rect x="47" y="350" width="26" height="9" fill={INK} stroke="#555" />
        {[
          [84, 316],
          [90, 328],
          [84, 340],
          [90, 352],
        ].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="3.6" fill={INK} stroke="#777" />
        ))}
        {strings(4, 58, 354, 8, 14)}
      </>
    ),
  },
  amp: {
    views: { ...OBJECT, detail: { x: 24, y: 58, w: 120, h: 150 } },
    draw: ({ palette }) => (
      <>
        <rect x="95" y="56" width="50" height="10" rx="4" fill="#2A2926" />
        <rect x="20" y="66" width="200" height="182" rx="6" fill={palette.primary} />
        <rect x="27" y="74" width="186" height="28" rx="2" fill={palette.secondary ?? METAL} />
        {[46, 64, 82, 100, 118, 136, 154, 172].map((x) => (
          <g key={x}>
            <circle cx={x} cy="88" r="5.2" fill={INK} stroke="#3a3a36" />
            <line x1={x} x2={x} y1="88" y2="83.5" stroke={CREAM} strokeWidth={0.9} />
          </g>
        ))}
        <circle cx="196" cy="88" r="3.6" fill="#BD6240" />
        <rect x="30" y="110" width="180" height="128" rx="2" fill={palette.trim ?? "#BDB6A4"} />
        <g stroke={INK} strokeOpacity={0.1} strokeWidth={0.5}>
          {Array.from({ length: 20 }, (_, i) => (
            <line key={i} x1="31" x2="209" y1={116 + i * 6} y2={116 + i * 6} />
          ))}
        </g>
        <rect x="30" y="110" width="180" height="128" rx="2" fill="none" stroke={palette.secondary ?? METAL} strokeWidth={1.4} />
        <rect x="98" y="118" width="44" height="10" rx="1.5" fill={palette.secondary ?? METAL} stroke="none" />
        <rect x="30" y="248" width="16" height="6" fill={INK} />
        <rect x="194" y="248" width="16" height="6" fill={INK} />
      </>
    ),
  },
  pedal: {
    views: { ...OBJECT, detail: { x: 72, y: 34, w: 96, h: 120 } },
    draw: ({ palette }) => (
      <>
        <rect x="58" y="96" width="12" height="18" rx="1" fill={METAL} />
        <rect x="170" y="96" width="12" height="18" rx="1" fill={METAL} />
        <rect x="70" y="40" width="100" height="200" rx="9" fill={palette.primary} />
        {[90, 120, 150].map((x) => (
          <g key={x}>
            <circle cx={x} cy="70" r="10" fill={INK} />
            <line x1={x} x2={x} y1="70" y2="62" stroke={CREAM} strokeWidth={1.4} />
          </g>
        ))}
        <circle cx="120" cy="98" r="2.6" fill="#C9372C" />
        <rect x="80" y="110" width="80" height="22" rx="2" fill={INK} fillOpacity={0.08} stroke="none" />
        <rect x="78" y="140" width="84" height="92" rx="5" fill={palette.trim ?? INK} />
        <g stroke={palette.primary} strokeOpacity={0.4} strokeWidth={0.8}>
          {[150, 158, 166, 174, 182, 190, 198, 206, 214, 222].map((y) => (
            <line key={y} x1="84" x2="156" y1={y} y2={y} />
          ))}
        </g>
      </>
    ),
  },
  multifx: {
    views: { ...OBJECT, detail: { x: 30, y: 84, w: 112, h: 140 } },
    draw: ({ palette }) => (
      <>
        <rect x="18" y="84" width="204" height="150" rx="7" fill={palette.primary} />
        <rect x="36" y="100" width="76" height="32" rx="2" fill="#9EAF8E" />
        <line x1="44" x2="96" y1="112" y2="112" stroke={INK} strokeOpacity={0.5} />
        <line x1="44" x2="80" y1="120" y2="120" stroke={INK} strokeOpacity={0.5} />
        {[46, 70, 94].map((x) => (
          <circle key={x} cx={x} cy="150" r="7" fill={INK} stroke="#555" />
        ))}
        <circle cx="54" cy="200" r="12" fill={METAL} />
        <circle cx="96" cy="200" r="12" fill={METAL} />
        <rect x="134" y="96" width="76" height="128" rx="4" fill={palette.trim ?? "#444"} />
        <g stroke={INK} strokeOpacity={0.5}>
          {[110, 122, 134, 146, 158, 170, 182, 194, 206].map((y) => (
            <line key={y} x1="142" x2="202" y1={y} y2={y} />
          ))}
        </g>
      </>
    ),
  },
  cymbal: {
    views: { ...OBJECT, detail: { x: 72, y: 80, w: 96, h: 120 } },
    draw: ({ fill }) => (
      <>
        <path d="M120 150 L120 266 M120 266 L84 290 M120 266 L156 290 M120 266 L120 292" strokeWidth={1.6} />
        <ellipse cx="120" cy="134" rx="106" ry="30" fill={fill} />
        {[84, 64, 44].map((rx) => (
          <ellipse key={rx} cx="120" cy="132" rx={rx} ry={rx * 0.27} fill="none" stroke={INK} strokeOpacity={0.18} strokeWidth={0.7} />
        ))}
        <ellipse cx="120" cy="128" rx="22" ry="8" fill={fill} />
        <rect x="117" y="114" width="6" height="12" fill={METAL} />
      </>
    ),
  },
  edrum: {
    views: { ...OBJECT, detail: { x: 140, y: 140, w: 80, h: 100 } },
    draw: ({ palette }) => (
      <>
        <g strokeWidth={1.4}>
          <path d="M40 110 L200 110 M60 110 L60 260 M180 110 L180 260 M120 200 L120 260" />
        </g>
        <ellipse cx="56" cy="88" rx="34" ry="9" fill={palette.trim ?? "#3A3935"} />
        <ellipse cx="188" cy="80" rx="34" ry="9" fill={palette.trim ?? "#3A3935"} />
        <ellipse cx="96" cy="132" rx="22" ry="8" fill={palette.primary} />
        <ellipse cx="96" cy="130" rx="18" ry="6" fill="#4A4945" />
        <ellipse cx="146" cy="132" rx="22" ry="8" fill={palette.primary} />
        <ellipse cx="146" cy="130" rx="18" ry="6" fill="#4A4945" />
        <ellipse cx="100" cy="182" rx="28" ry="9" fill={palette.primary} />
        <ellipse cx="100" cy="180" rx="23" ry="7" fill="#4A4945" />
        <rect x="160" y="168" width="40" height="26" rx="2" fill={palette.primary} />
        <rect x="166" y="174" width="16" height="8" fill="#9EAF8E" />
        <rect x="112" y="226" width="20" height="40" rx="2" fill={palette.primary} />
      </>
    ),
  },
  piano: {
    views: { ...OBJECT, detail: { x: 8, y: 100, w: 80, h: 100 } },
    draw: ({ palette }) => keys(palette, 52, 228, false),
  },
  keyboard: {
    views: { ...OBJECT, detail: { x: 8, y: 92, w: 88, h: 110 } },
    draw: ({ palette }) => keys(palette, 36, 228, true),
  },
  mic: {
    views: { ...OBJECT, detail: { x: 72, y: 20, w: 96, h: 120 } },
    draw: ({ palette }) => (
      <g transform="rotate(-14 120 150)">
        <path d="M98 108 L142 108 L134 256 Q120 264 106 256 Z" fill={palette.primary} />
        <rect x="104" y="244" width="32" height="20" rx="3" fill={METAL} />
        <rect x="96" y="96" width="48" height="14" rx="2" fill={METAL} />
        <circle cx="120" cy="64" r="38" fill={palette.trim ?? METAL} />
        <g stroke={INK} strokeOpacity={0.28} strokeWidth={0.6}>
          {Array.from({ length: 12 }, (_, i) => {
            const y = 32 + i * 6;
            const half = Math.sqrt(Math.max(0, 38 ** 2 - (y - 64) ** 2));
            return <line key={`h${i}`} x1={120 - half} x2={120 + half} y1={y} y2={y} />;
          })}
          {Array.from({ length: 12 }, (_, i) => {
            const x = 88 + i * 6;
            const half = Math.sqrt(Math.max(0, 38 ** 2 - (x - 120) ** 2));
            return <line key={`v${i}`} y1={64 - half} y2={64 + half} x1={x} x2={x} />;
          })}
        </g>
        <circle cx="120" cy="64" r="38" fill="none" />
      </g>
    ),
  },
  interface: {
    views: { ...OBJECT, detail: { x: 20, y: 100, w: 96, h: 120 } },
    draw: ({ palette }) => (
      <>
        <rect x="16" y="118" width="208" height="76" rx="8" fill={palette.primary} />
        {[52, 100].map((x) => (
          <g key={x}>
            <circle cx={x} cy="156" r="20" fill="none" stroke="#E8E4DA" strokeWidth={2} />
            <circle cx={x} cy="156" r="15" fill={INK} />
            <circle cx={x} cy="156" r="6" fill="#2E2E2B" />
            <circle cx={x - 5} cy="150" r="1.4" fill={METAL} stroke="none" />
            <circle cx={x + 5} cy="150" r="1.4" fill={METAL} stroke="none" />
            <circle cx={x} cy="163" r="1.4" fill={METAL} stroke="none" />
          </g>
        ))}
        <circle cx="160" cy="156" r="20" fill={INK} />
        <line x1="160" x2="152" y1="156" y2="141" stroke={CREAM} strokeWidth={1.4} />
        <circle cx="203" cy="170" r="6" fill={INK} />
        <rect x="190" y="134" width="22" height="8" rx="2" fill={INK} fillOpacity={0.4} stroke="none" />
      </>
    ),
  },
  strings: {
    views: { ...OBJECT, detail: { x: 72, y: 80, w: 96, h: 120 } },
    draw: ({ palette }) => (
      <>
        <rect x="64" y="36" width="112" height="216" rx="3" fill={palette.primary} />
        <rect x="64" y="36" width="112" height="44" rx="3" fill={palette.trim ?? INK} />
        <rect x="64" y="226" width="112" height="10" fill={palette.secondary ?? "#BD6240"} stroke="none" />
        {[44, 36, 28, 20].map((r) => (
          <circle key={r} cx="120" cy="150" r={r} fill="none" stroke="#8C877C" strokeWidth={r === 44 ? 1.4 : 0.8} />
        ))}
        <path d="M164 150 C176 160 184 176 188 196" stroke="#8C877C" strokeWidth={0.9} />
        <line x1="78" x2="140" y1="52" y2="52" stroke={CREAM} strokeWidth={2} />
        <line x1="78" x2="118" y1="62" y2="62" stroke={CREAM} strokeWidth={1.2} />
      </>
    ),
  },
  sticks: {
    views: { ...OBJECT, detail: { x: 56, y: 10, w: 96, h: 120 } },
    draw: ({ palette }) => (
      <>
        {[0, 28].map((dx) => (
          <g key={dx} transform={`rotate(${dx ? 8 : -6} 120 150) translate(${dx - 14} 0)`}>
            <path d="M114 44 C114 34 126 34 126 44 L129 270 C129 276 111 276 111 270 Z" fill={palette.primary} />
            <ellipse cx="120" cy="34" rx="5" ry="7" fill={palette.secondary ?? palette.primary} />
          </g>
        ))}
      </>
    ),
  },
};

for (const k of ["offset", "singlecut", "tele", "doublecut", "dreadnought", "roundshoulder", "classical"] as const)
  TIGHT[k] = { x: 6, y: 0, w: 108, h: 354 };
for (const k of ["bass-p", "bass-j", "bass-sr"] as const) TIGHT[k] = { x: 4, y: 0, w: 112, h: 396 };

function keys(palette: FinishPalette, whiteCount: number, width: number, portable: boolean) {
  const x0 = 6;
  const kw = width / whiteCount;
  const top = portable ? 150 : 140;
  const h = portable ? 46 : 52;
  // Black-key pattern per octave starting on C: C# D# _ F# G# A# _
  const pattern = [1, 1, 0, 1, 1, 1, 0];
  const start = portable ? 0 : 5; // 88 keys start on A
  return (
    <>
      <rect x={x0 - 2} y={portable ? 96 : 116} width={width + 4} height={portable ? 106 : 82} rx="5" fill={palette.primary} />
      {portable && (
        <>
          <circle cx="34" cy="122" r="14" fill="#2E2E2B" />
          <circle cx="206" cy="122" r="14" fill="#2E2E2B" />
          <rect x="96" y="110" width="48" height="20" rx="1" fill="#9EAF8E" />
        </>
      )}
      {!portable && <rect x="96" y="124" width="48" height="6" rx="1" fill="#2E2E2B" />}
      {Array.from({ length: whiteCount }, (_, i) => (
        <rect key={i} x={x0 + i * kw} y={top} width={kw} height={h} fill={palette.trim ?? "#F4F1E9"} strokeWidth={0.5} />
      ))}
      {Array.from({ length: whiteCount - 1 }, (_, i) =>
        pattern[(i + start) % 7] ? (
          <rect key={`b${i}`} x={x0 + (i + 1) * kw - kw * 0.32} y={top} width={kw * 0.64} height={h * 0.6} fill={INK} stroke="none" />
        ) : null,
      )}
    </>
  );
}
