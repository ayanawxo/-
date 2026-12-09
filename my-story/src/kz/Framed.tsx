import React from 'react';
import {AbsoluteFill, Easing, Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import captions from './captions.json';
import {fontCss} from './Kazakh';

export const FRAMED_DURATION = 4169;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// white canvas, the original video sits in the middle like a framed photo
const BOX = {x: 90, y: 262, w: 900, h: 1600};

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
      <div style={{position: 'absolute', top: 34, left: 0, right: 0, textAlign: 'center', fontFamily: 'Mont, sans-serif', fontWeight: 800, fontSize: 86, lineHeight: 1.2, color: '#111', letterSpacing: '-0.01em'}}>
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
type Cat = {file: string; w: number; h: number; cx: number; cy: number; t0: number; t1: number; rot: number};
const CATS: Cat[] = [
  {file: 'cat_ru.png', w: 250, h: 356, cx: 905, cy: 560, t0: 0.5, t1: 3.9, rot: 9},
  {file: 'cat_wet.png', w: 270, h: 311, cx: 175, cy: 1215, t0: 1.9, t1: 4.1, rot: -8},
  {file: 'cat_wave.png', w: 330, h: 391, cx: 880, cy: 1170, t0: 4.0, t1: 7.2, rot: 8},
];

const Cats: React.FC<{t: number; fps: number}> = ({t, fps}) => (
  <>
    {CATS.map((c, i) => {
      if (t < c.t0 - 0.05 || t > c.t1 + 0.5) return null;
      const sp = spring({frame: Math.max(0, (t - c.t0) * fps), fps, config: {damping: 8, stiffness: 150, mass: 0.75}});
      const out = interpolate(t, [c.t1 - 0.2, c.t1 + 0.3], [1, 0], {...clamp, easing: Easing.in(Easing.cubic)});
      const wob = Math.sin((t - c.t0) * 5 + i) * 3.5;
      const bob = Math.sin(t * 3.2 + i * 2) * 8;
      return (
        <Img
          key={i}
          src={staticFile(`stickers/${c.file}`)}
          style={{position: 'absolute', left: c.cx - c.w / 2, top: c.cy - c.h / 2 + bob, width: c.w, height: c.h, opacity: out, transform: `scale(${sp * (0.4 + 0.6 * out)}) rotate(${(c.rot + wob) * sp}deg)`, filter: stickerFilter}}
        />
      );
    })}
  </>
);

// ---------------- subtitles ----------------
type CW = {t: string; s: number; e: number; hl: boolean};
type CP = {start: number; end: number; words: CW[]};

const Subs: React.FC<{t: number; fps: number}> = ({t, fps}) => {
  const page = (captions as CP[]).find((p) => t >= p.start - 0.02 && t <= p.end);
  if (!page) return null;
  const pin = interpolate(t, [page.start, page.start + 0.1], [0, 1], clamp);
  const pout = interpolate(t, [page.end - 0.07, page.end], [1, 0], clamp);
  return (
    <AbsoluteFill style={{top: 1480, alignItems: 'center', justifyContent: 'flex-start', opacity: Math.min(pin, pout)}}>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 18, rowGap: 4, width: 840, fontFamily: 'Mont, sans-serif', fontWeight: 800, fontSize: 68, lineHeight: 1.12, textTransform: 'uppercase'}}>
        {page.words.map((w, i) => {
          const shown = t >= w.s - 0.03;
          const sp = spring({frame: Math.max(0, (t - (w.s - 0.03)) * fps), fps, config: {damping: 11, stiffness: 190, mass: 0.6}});
          return (
            <span
              key={i}
              style={{
                display: 'inline-block',
                opacity: shown ? 1 : 0,
                transform: `scale(${0.72 + 0.28 * sp}) translateY(${(1 - sp) * 14}px)`,
                color: w.hl ? '#111' : '#fff',
                background: w.hl ? '#ffe14a' : undefined,
                padding: w.hl ? '0 14px' : undefined,
                borderRadius: w.hl ? 16 : undefined,
                WebkitTextStroke: w.hl ? '0' : '10px #111',
                paintOrder: 'stroke fill',
                textShadow: w.hl ? undefined : '0 5px 0 rgba(0,0,0,0.35)',
                boxShadow: w.hl ? '0 5px 0 #111' : undefined,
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

export const Framed: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{backgroundColor: '#ffffff'}}>
      <style>{fontCss}</style>
      <div style={{position: 'absolute', left: BOX.x, top: BOX.y, width: BOX.w, height: BOX.h, borderRadius: 44, overflow: 'hidden', boxShadow: '0 18px 50px rgba(0,0,0,0.22)', background: '#000'}}>
        <OffthreadVideo src={staticFile('framed.mp4')} muted style={{width: BOX.w, height: BOX.h}} />
      </div>
      <Subs t={t} fps={fps} />
      <Cats t={t} fps={fps} />
      <Hook t={t} fps={fps} />
    </AbsoluteFill>
  );
};
