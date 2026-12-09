import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Freeze,
  OffthreadVideo,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import captions from './captions.json';

export const FPS = 30;
export const DURATION = 1657; // 55.23s
const W = 1080;
const H = 1920;

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const inOut = Easing.inOut(Easing.cubic);

// ---- shot changes in the source video ---------------------------------------
type CutType = 'swipeUp' | 'whipL' | 'whipR' | 'zoom';
type Cut = {t: number; type: CutType; half: number};
const CUTS: Cut[] = [
  {t: 4.533, type: 'swipeUp', half: 0.42}, // shot 1 (steps) -> shot 2 (cafe): hero transition
  {t: 12.1, type: 'whipL', half: 0.2},
  {t: 14.333, type: 'zoom', half: 0.2},
  {t: 16.433, type: 'whipR', half: 0.2},
  {t: 19.2, type: 'zoom', half: 0.2},
  {t: 23.233, type: 'whipL', half: 0.2},
  {t: 27.2, type: 'whipR', half: 0.2},
  {t: 31.233, type: 'zoom', half: 0.2},
  {t: 35.233, type: 'whipL', half: 0.2},
  {t: 39.233, type: 'zoom', half: 0.2},
];
const cutFrame = (c: Cut) => Math.round(c.t * FPS);
const MATTE_LAST = 149; // matte PNGs exist for frames 0..149

export const fontCss = `
@font-face{font-family:'PlayfairI';font-weight:700;font-style:italic;
  src:url(${staticFile('playfair-display-cyrillic-700-italic.woff2')}) format('woff2');
  unicode-range:U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116;}
@font-face{font-family:'PlayfairI';font-weight:700;font-style:italic;
  src:url(${staticFile('playfair-display-latin-700-italic.woff2')}) format('woff2');
  unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;}
@font-face{font-family:'Mont';font-weight:800;font-style:normal;
  src:url(${staticFile('fonts/montserrat-cyrillic-800-normal.woff2')}) format('woff2');
  unicode-range:U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116;}
@font-face{font-family:'Mont';font-weight:800;font-style:normal;
  src:url(${staticFile('fonts/montserrat-latin-800-normal.woff2')}) format('woff2');
  unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;}
`;

// ---- video layers -------------------------------------------------------------
export const Vid: React.FC<{freezeAt?: number}> = ({freezeAt}) => {
  const v = (
    <OffthreadVideo src={staticFile('proxy.mp4')} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
  );
  return freezeAt === undefined ? v : <Freeze frame={freezeAt}>{v}</Freeze>;
};

export const Cutout: React.FC<{frame: number}> = ({frame}) => {
  const f = Math.min(frame, MATTE_LAST);
  const url = staticFile(`matte/m_${String(f).padStart(4, '0')}.png`);
  return (
    <AbsoluteFill style={{WebkitMaskImage: `url(${url})`, maskImage: `url(${url})`, WebkitMaskSize: '100% 100%', maskSize: '100% 100%'}}>
      <Vid />
    </AbsoluteFill>
  );
};

// ---- 3D title -----------------------------------------------------------------
export const Extruded: React.FC<{text: string; face: string; side: [string, string]; size: number; depth: number}> = ({text, face, side, size, depth}) => {
  const n = 26;
  const layers = Array.from({length: n + 1}, (_, idx) => ({i: n - idx, k: (n - idx) / n}));
  const mix = (a: number[], b: number[], k: number) => a.map((x, j) => Math.round(x + (b[j] - x) * k));
  const A = side[0].split(',').map(Number);
  const B = side[1].split(',').map(Number);
  return (
    <div style={{position: 'relative', transformStyle: 'preserve-3d', fontFamily: 'PlayfairI, serif', fontStyle: 'italic', fontWeight: 700, fontSize: size, lineHeight: 1, whiteSpace: 'nowrap', textAlign: 'center'}}>
      {layers.map(({i, k}) => (
        <div
          key={i}
          style={{
            position: i === 0 ? 'relative' : 'absolute',
            left: 0,
            right: 0,
            top: 0,
            transform: `translateZ(${-k * depth}px)`,
            color: i === 0 ? face : `rgb(${mix(A, B, k).join(',')})`,
            textShadow: i === n ? '0 40px 60px rgba(0,0,0,0.55)' : undefined,
          }}
        >
          {text}
        </div>
      ))}
    </div>
  );
};

const Title: React.FC<{t: number}> = ({t}) => {
  const start = 0.35;
  const flyStart = 3.3;
  const flyEnd = 4.05;
  if (t < start || t > flyEnd) return null;
  const inP = interpolate(t, [start, start + 1.2], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const fly = interpolate(t, [flyStart, flyEnd], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
  const drift = interpolate(t, [start, flyStart], [0, 1], clamp);
  const tz = interpolate(inP, [0, 1], [-500, 0]) + drift * 90 + fly * 1180;
  const tilt = 28 - 6 * drift - 12 * fly;
  const opacity = inP * (1 - interpolate(fly, [0.55, 1], [0, 1], clamp));
  const blur = (1 - inP) * 16 + fly * 10;
  const rise = (1 - inP) * 80;
  return (
    <AbsoluteFill style={{perspective: 1500, perspectiveOrigin: '50% 62%'}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 780,
          opacity,
          filter: `blur(${blur}px)`,
          transformStyle: 'preserve-3d',
          transformOrigin: '50% 60%',
          transform: `translateY(${rise}px) translateZ(${tz}px) rotateX(${tilt}deg) rotateZ(-3deg)`,
        }}
      >
        <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, transformStyle: 'preserve-3d'}}>
          <Extruded text="Моя" face="#fff1d6" side={['150,28,40', '48,6,14']} size={205} depth={40} />
          <Extruded text="История" face="#e3182f" side={['120,12,28', '38,4,10']} size={186} depth={40} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---- subtitles ----------------------------------------------------------------
type CapWord = {t: string; s: number; e: number; hl: boolean};
type CapPage = {start: number; end: number; words: CapWord[]};

export const Subtitles: React.FC<{t: number}> = ({t}) => {
  const page = (captions as CapPage[]).find((p) => t >= p.start - 0.02 && t <= p.end);
  if (!page) return null;
  const pageIn = interpolate(t, [page.start, page.start + 0.12], [0, 1], clamp);
  const pageOut = interpolate(t, [page.end - 0.08, page.end], [1, 0], clamp);
  return (
    <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', top: 1250, opacity: Math.min(pageIn, pageOut)}}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          columnGap: 30,
          rowGap: 4,
          width: 940,
          fontFamily: 'Mont, sans-serif',
          fontWeight: 800,
          fontSize: 78,
          lineHeight: 1.14,
          textTransform: 'uppercase',
          letterSpacing: '-0.005em',
        }}
      >
        {page.words.map((w, i) => {
          const shown = t >= w.s - 0.03;
          const pop = interpolate(t, [w.s - 0.03, w.s + 0.14], [0, 1], {...clamp, easing: Easing.out(Easing.back(2.2))});
          const active = t >= w.s && t < w.e + 0.05;
          const color = w.hl ? '#ffc65a' : '#ffffff';
          return (
            <span
              key={i}
              style={{
                opacity: shown ? 1 : 0,
                transform: `scale(${0.7 + 0.3 * pop + (w.hl ? 0.05 : 0)}) translateY(${(1 - pop) * 14}px)`,
                color,
                WebkitTextStroke: '0px',
                textShadow: w.hl
                  ? '0 0 28px rgba(255,170,60,0.75), 0 4px 0 rgba(90,40,0,0.85), 0 8px 26px rgba(0,0,0,0.7)'
                  : '0 4px 0 rgba(0,0,0,0.55), 0 8px 26px rgba(0,0,0,0.7)',
                filter: active && w.hl ? 'brightness(1.12)' : undefined,
                display: 'inline-block',
              }}
            >
              {w.t}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---- film look ------------------------------------------------------------------
export const Grain: React.FC<{frame: number}> = ({frame}) => (
  <AbsoluteFill style={{mixBlendMode: 'overlay', opacity: 0.16, pointerEvents: 'none'}}>
    <svg width={W} height={H} viewBox="0 0 540 960" preserveAspectRatio="none">
      <filter id="g">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={frame % 24} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="540" height="960" filter="url(#g)" />
    </svg>
  </AbsoluteFill>
);

// ---- main -----------------------------------------------------------------------
export const Story: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const t = frame / fps;

  const cut = CUTS.find((c) => Math.abs(t - c.t) < c.half);
  const p = cut ? inOut(interpolate(t, [cut.t - cut.half, cut.t + cut.half], [0, 1], clamp)) : 0;
  const sp = Math.sin(Math.PI * p); // 0 -> 1 -> 0

  // slow push-in on the girl while the title is up
  const zoom = interpolate(t, [0, 3.4], [1, 1.1], {...clamp, easing: Easing.inOut(Easing.quad)});

  let aStyle: React.CSSProperties = {};
  let bStyle: React.CSSProperties = {};
  let flash = 0;
  let seam: React.ReactNode = null;
  let blurFilter: string | undefined;
  let aOn = true;
  let bOn = false;

  if (cut) {
    const cf = cutFrame(cut);
    bOn = true;
    if (cut.type === 'swipeUp') {
      aStyle = {transform: `translateY(${-p * H}px) scale(${1 + 0.12 * p}) rotate(${-1.2 * sp}deg)`};
      bStyle = {transform: `translateY(${(1 - p) * H}px) scale(${1 + 0.12 * (1 - p)}) rotate(${1.2 * sp}deg)`};
      blurFilter = `url(#vblur)`;
      flash = 0.3 * sp;
      const y = H * (1 - p);
      seam = (
        <div style={{position: 'absolute', left: 0, width: W, top: y - 5, height: 10, background: 'linear-gradient(90deg, transparent, #fff 15%, #ffe8c4 50%, #fff 85%, transparent)', boxShadow: '0 0 60px 26px rgba(255,205,140,0.85)', opacity: sp > 0.02 ? 1 : 0}} />
      );
    } else if (cut.type === 'whipL' || cut.type === 'whipR') {
      const dir = cut.type === 'whipL' ? -1 : 1;
      aStyle = {transform: `translateX(${dir * p * W}px) scale(${1 + 0.08 * p})`};
      bStyle = {transform: `translateX(${-dir * (1 - p) * W}px) scale(${1 + 0.08 * (1 - p)})`};
      blurFilter = `url(#hblur)`;
      flash = 0.18 * sp;
    } else {
      aOn = p < 0.5;
      aStyle = {transform: `scale(${1 + 0.5 * p})`, filter: `blur(${14 * p}px)`};
      bStyle = {transform: `scale(${1.4 - 0.4 * p})`, filter: `blur(${14 * (1 - p)}px)`};
      flash = 0.55 * sp;
    }
    void cf;
  }

  const stdV = 70 * sp;
  const stdH = 55 * sp;
  const cf = cut ? cutFrame(cut) : 0;
  const inTitle = t < 4.7;

  const fadeIn = interpolate(t, [0, 0.5], [0, 1], clamp);
  const fadeOut = interpolate(frame, [durationInFrames - 20, durationInFrames - 1], [1, 0], clamp);

  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{fontCss}</style>
      <svg width="0" height="0" style={{position: 'absolute'}}>
        <filter id="vblur"><feGaussianBlur stdDeviation={`0 ${stdV}`} /></filter>
        <filter id="hblur"><feGaussianBlur stdDeviation={`${stdH} 0`} /></filter>
      </svg>

      <AbsoluteFill style={{filter: 'contrast(1.08) saturate(0.92)', overflow: 'hidden'}}>
        {/* clip B (incoming): held on its first frame until the cut */}
        {cut && bOn && (
          <AbsoluteFill style={{...bStyle, filter: [bStyle.filter, blurFilter].filter(Boolean).join(' ') || undefined, willChange: 'transform'}}>
            <Vid freezeAt={Math.max(frame, cf)} />
          </AbsoluteFill>
        )}
        {/* clip A (outgoing / live) */}
        {aOn && (
          <AbsoluteFill style={{...aStyle, filter: [aStyle.filter, blurFilter].filter(Boolean).join(' ') || undefined, willChange: 'transform'}}>
            <AbsoluteFill style={{transform: inTitle ? `scale(${zoom})` : undefined, transformOrigin: '50% 80%'}}>
              <Vid freezeAt={cut ? Math.min(frame, cf - 1) : undefined} />
              {inTitle && <Title t={t} />}
              {inTitle && t < 3.5 && frame <= MATTE_LAST && <Cutout frame={frame} />}
            </AbsoluteFill>
          </AbsoluteFill>
        )}
        {seam}
      </AbsoluteFill>

      {/* cinematic grade: teal shadows / warm highlights */}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(20,60,80,0.35) 0%, rgba(0,0,0,0) 45%, rgba(255,150,70,0.22) 100%)', mixBlendMode: 'soft-light'}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)'}} />

      {/* light burst */}
      <AbsoluteFill style={{opacity: flash, background: 'radial-gradient(ellipse at 50% 55%, rgba(255,244,225,1) 0%, rgba(255,205,140,0.9) 40%, rgba(255,150,70,0.55) 100%)', mixBlendMode: 'screen'}} />

      <Subtitles t={t} />
      <Grain frame={frame} />
      <AbsoluteFill style={{backgroundColor: '#000', opacity: 1 - fadeIn * fadeOut}} />
    </AbsoluteFill>
  );
};
