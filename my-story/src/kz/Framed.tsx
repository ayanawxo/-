import React from 'react';
import {AbsoluteFill, Easing, Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import captions from './captions2.json';
import {fontCss} from './Kazakh';

export const FRAMED_DURATION = 4169;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// white canvas, the original video sits in the middle like a framed photo
const BOX = {x: 140, y: 249, w: 800, h: 1422};
const fontB = ['cyrillic','cyrillic-ext','latin'].map((n) => `@font-face{font-family:'MontB';font-weight:700;font-style:normal;src:url(${staticFile('fonts/montserrat-' + n + '-700-normal.woff2')}) format('woff2');unicode-range:${n === 'cyrillic' ? 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116' : n === 'cyrillic-ext' ? 'U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F' : 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'};}`).join('\n');

const stickerFilter = [
  ...[[8, 0], [-8, 0], [0, 8], [0, -8], [6, 6], [-6, 6], [6, -6], [-6, -6]].map(([x, y]) => `drop-shadow(${x}px ${y}px 0 #fff)`),
  'drop-shadow(0 0 1.5px rgba(0,0,0,0.5))',
  'drop-shadow(0 14px 16px rgba(0,0,0,0.30))',
].join(' ');

// ---------------- hook ----------------
const HookWord: React.FC<{text: string; delay: number; t: number; fps: number}> = ({text, delay, t, fps}) => {
  const f = Math.max(0, (t - delay) * fps);
  const sp = spring({frame: f, fps, config: {damping: 13, stiffness: 150, mass: 0.7}});
  return (
    <span style={{display: 'inline-block', opacity: interpolate(f, [0, 5], [0, 1], clamp), transform: `translateY(${(1 - sp) * 50}px) scale(${0.7 + 0.3 * sp})`, filter: `blur(${(1 - sp) * 8}px)`}}>
      {text}
    </span>
  );
};

const Hook: React.FC<{t: number; fps: number}> = ({t, fps}) => {
  const end = 4.1;
  if (t > end + 0.1) return null;
  const out = interpolate(t, [3.6, end], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const wipe = interpolate(t, [1.2, 1.75], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  return (
    <AbsoluteFill style={{opacity: 1 - out, transform: `translateY(${-out * 30}px)`, filter: `blur(${out * 10}px)`}}>
      <div style={{position: 'absolute', top: 36, left: 0, right: 0, textAlign: 'center', fontFamily: 'Mont, sans-serif', fontWeight: 800, fontSize: 72, lineHeight: 1.2, color: '#111', letterSpacing: '-0.01em'}}>
        <div>
          <HookWord text="Орысша" delay={0.1} t={t} fps={fps} /> <HookWord text="білмегенім" delay={0.28} t={t} fps={fps} />
        </div>
        <div style={{display: 'inline-block'}}>
          <HookWord text="үшін" delay={0.5} t={t} fps={fps} />{' '}
          <span style={{position: 'relative', display: 'inline-block'}}>
            <span style={{position: 'absolute', left: -14, right: -14, top: '14%', bottom: '4%', borderRadius: 14, background: 'linear-gradient(90deg,#ff8ec7,#ffd36e)', transform: `scaleX(${wipe}) rotate(-1.5deg)`, transformOrigin: 'left center'}} />
            <span style={{position: 'relative'}}>
              <HookWord text="ұялатынмын" delay={0.72} t={t} fps={fps} />
            </span>
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------- meme cat stickers (start only) ----------------
type Cat = {file: string; w: number; h: number; cx: number; cy: number; t0: number; t1: number; rot: number; card?: boolean};
const CATS: Cat[] = [
  {file: 'ru_flag.jpg', w: 400, h: 267, cx: 835, cy: 395, t0: 0.5, t1: 3.9, rot: 7, card: true},
  {file: 'cat_wet.png', w: 250, h: 288, cx: 150, cy: 1230, t0: 1.9, t1: 4.1, rot: -8},
  {file: 'cat_wave.png', w: 300, h: 355, cx: 905, cy: 1190, t0: 4.0, t1: 7.2, rot: 8},
  // "привет"
  {file: 'cat_wave.png', w: 300, h: 355, cx: 905, cy: 1190, t0: 26.0, t1: 28.7, rot: 8},
  // "жеп қалатынмын": two stickers
  {file: 'cat_wet.png', w: 250, h: 288, cx: 150, cy: 1230, t0: 66.3, t1: 69.2, rot: -8},
  {file: 'ru_flag.jpg', w: 400, h: 267, cx: 835, cy: 395, t0: 66.45, t1: 69.3, rot: 7, card: true},
];

const Cats: React.FC<{t: number; fps: number}> = ({t, fps}) => (
  <>
    {CATS.map((c, i) => {
      if (t < c.t0 - 0.05 || t > c.t1 + 0.5) return null;
      const sp = spring({frame: Math.max(0, (t - c.t0) * fps), fps, config: {damping: 8, stiffness: 150, mass: 0.75}});
      const out = interpolate(t, [c.t1 - 0.2, c.t1 + 0.3], [1, 0], {...clamp, easing: Easing.in(Easing.cubic)});
      const wob = Math.sin((t - c.t0) * 5 + i) * 3;
      const bob = Math.sin(t * 3.2 + i * 2) * 7;
      return (
        <Img
          key={i}
          src={staticFile(`stickers/${c.file}`)}
          style={{
            position: 'absolute', left: c.cx - c.w / 2, top: c.cy - c.h / 2 + bob, width: c.w, height: c.h, opacity: out,
            transform: `scale(${sp * (0.4 + 0.6 * out)}) rotate(${(c.rot + wob) * sp}deg)`,
            ...(c.card ? {borderRadius: 30, border: '10px solid #fff', boxSizing: 'border-box', objectFit: 'cover', boxShadow: '0 14px 30px rgba(0,0,0,0.35)'} : {filter: stickerFilter}),
          }}
        />
      );
    })}
  </>
);

// ---------------- subtitles ----------------
type CW = {t: string; s: number; e: number; hl: boolean};
type CP = {start: number; end: number; words: CW[]};

const Subs: React.FC<{t: number}> = ({t}) => {
  const page = (captions as CP[]).find((p) => t >= p.start - 0.02 && t <= p.end);
  if (!page) return null;
  const pin = interpolate(t, [page.start - 0.02, page.start + 0.18], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const pout = interpolate(t, [page.end - 0.12, page.end], [1, 0], clamp);
  return (
    <AbsoluteFill style={{top: 'auto', height: 'auto', width: BOX.w - 72, bottom: 345, left: BOX.x + 36, alignItems: 'center', justifyContent: 'flex-end', opacity: Math.min(pin, pout), transform: `translateY(${(1 - pin) * 10}px)`}}>
      <div
        style={{
          width: '100%',
          fontFamily: 'MontB, sans-serif',
          fontWeight: 700,
          fontSize: 56,
          lineHeight: 1.28,
          textAlign: 'center',
          textWrap: 'balance' as any,
          letterSpacing: '0.005em',
          textShadow: '0 2px 3px rgba(0,0,0,0.7), 0 4px 24px rgba(0,0,0,0.6)',
        }}
      >
        {page.words.map((w, i) => {
          const on = interpolate(t, [w.s - 0.04, w.s + 0.12], [0, 1], clamp);
          const base = w.hl ? [255, 216, 77] : [255, 255, 255];
          const a = 0.72 + 0.28 * on;
          return (
            <React.Fragment key={i}>
              <span style={{color: `rgba(${base[0]},${base[1]},${base[2]},${a})`}}>{w.t}</span>
              {i < page.words.length - 1 ? ' ' : ''}
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const Framed: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{backgroundColor: '#ffffff'}}>
      <style>{fontCss}{fontB}</style>
      <div style={{position: 'absolute', left: BOX.x, top: BOX.y, width: BOX.w, height: BOX.h, borderRadius: 44, overflow: 'hidden', boxShadow: '0 18px 50px rgba(0,0,0,0.22)', background: '#000'}}>
        <OffthreadVideo src={staticFile('framed2.mp4')} muted style={{width: BOX.w, height: BOX.h}} />
      </div>
      <Subs t={t} />
      <Cats t={t} fps={fps} />
      <Hook t={t} fps={fps} />
    </AbsoluteFill>
  );
};
