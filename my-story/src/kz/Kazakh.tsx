import React from 'react';
import {AbsoluteFill, Easing, Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import captions from './captions.json';
import stickers from './stickers.json';

export const KZ_DURATION = 4169; // 138.97 s @ 30fps
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const ff = (file: string, range: string) => `@font-face{font-family:'Mont';font-weight:800;font-style:normal;
  src:url(${staticFile('fonts/' + file)}) format('woff2');unicode-range:${range};}`;
export const fontCss = [
  ff('montserrat-cyrillic-800-normal.woff2', 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'),
  ff('montserrat-cyrillic-ext-800-normal.woff2', 'U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F'),
  ff('montserrat-latin-800-normal.woff2', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'),
].join('\n');

const SHIFT = 150; // person sits lower so there is headroom for the hook and stickers

// ---------------- hook ----------------
const HookWord: React.FC<{text: string; delay: number; t: number; fps: number}> = ({text, delay, t, fps}) => {
  const f = Math.max(0, (t - delay) * fps);
  const sp = spring({frame: f, fps, config: {damping: 13, stiffness: 150, mass: 0.7}});
  return (
    <span
      style={{
        display: 'inline-block',
        opacity: interpolate(f, [0, 5], [0, 1], clamp),
        transform: `translateY(${(1 - sp) * 60}px) scale(${0.7 + 0.3 * sp})`,
        filter: `blur(${(1 - sp) * 8}px)`,
      }}
    >
      {text}
    </span>
  );
};

const Hook: React.FC<{t: number; fps: number}> = ({t, fps}) => {
  const end = 4.1;
  if (t > end + 0.1) return null;
  const out = interpolate(t, [3.6, end], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const wipe = interpolate(t, [1.2, 1.75], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const stk = spring({frame: Math.max(0, (t - 1.9) * fps), fps, config: {damping: 9, stiffness: 140, mass: 0.8}});
  return (
    <AbsoluteFill style={{opacity: 1 - out, transform: `translateY(${-out * 40}px)`, filter: `blur(${out * 10}px)`}}>
      <div style={{position: 'absolute', top: 92, left: 0, right: 0, textAlign: 'center', fontFamily: 'Mont, sans-serif', fontWeight: 800, fontSize: 95, lineHeight: 1.22, color: '#111', letterSpacing: '-0.01em'}}>
        <div>
          <HookWord text="Орысша" delay={0.1} t={t} fps={fps} />{' '}
          <HookWord text="білмегенім" delay={0.28} t={t} fps={fps} />
        </div>
        <div style={{position: 'relative', display: 'inline-block', marginTop: 4}}>
          <HookWord text="үшін" delay={0.5} t={t} fps={fps} />{' '}
          <span style={{position: 'relative', display: 'inline-block'}}>
            <span
              style={{
                position: 'absolute',
                left: -14,
                right: -14,
                top: '14%',
                bottom: '4%',
                borderRadius: 14,
                background: 'linear-gradient(90deg,#ff8ec7,#ffd36e)',
                transform: `scaleX(${wipe}) rotate(-1.5deg)`,
                transformOrigin: 'left center',
              }}
            />
            <span style={{position: 'relative'}}>
              <HookWord text="ұялатынмын" delay={0.72} t={t} fps={fps} />
            </span>
          </span>
        </div>
      </div>
      <Img
        src={staticFile('stickers/1f648.svg')}
        style={{position: 'absolute', top: 330, right: 70, width: 190, height: 190, transform: `scale(${stk}) rotate(${12 * stk}deg)`, filter: stickerFilter}}
      />
    </AbsoluteFill>
  );
};

// ---------------- stickers ----------------
const stickerFilter = [
  ...[[7, 0], [-7, 0], [0, 7], [0, -7], [5, 5], [-5, 5], [5, -5], [-5, -5]].map(([x, y]) => `drop-shadow(${x}px ${y}px 0 #fff)`),
  'drop-shadow(0 0 1.5px rgba(0,0,0,0.55))',
  'drop-shadow(0 12px 14px rgba(0,0,0,0.22))',
].join(' ');

const SLOTS = {
  L: [[165, 640], [215, 330], [150, 880]],
  R: [[915, 700], [865, 340], [930, 930]],
} as const;

const Stickers: React.FC<{t: number; fps: number}> = ({t, fps}) => {
  return (
    <>
      {(stickers as {t: number; dur: number; code: string; slot: 'L' | 'R'}[]).map((s, i) => {
        if (t < s.t - 0.05 || t > s.t + s.dur + 0.4) return null;
        const f = (t - s.t) * fps;
        const sp = spring({frame: Math.max(0, f), fps, config: {damping: 8, stiffness: 150, mass: 0.7}});
        const out = interpolate(t, [s.t + s.dur - 0.25, s.t + s.dur + 0.25], [1, 0], {...clamp, easing: Easing.in(Easing.cubic)});
        const [x, y] = SLOTS[s.slot][i % 3];
        const rot = (s.slot === 'L' ? -1 : 1) * (8 + (i % 4) * 3) + Math.sin(t * 2.4 + i) * 3;
        const bob = Math.sin(t * 3 + i * 1.7) * 7;
        const size = 215;
        return (
          <Img
            key={i}
            src={staticFile(`stickers/${s.code}.svg`)}
            style={{
              position: 'absolute',
              left: x - size / 2,
              top: y - size / 2 + bob,
              width: size,
              height: size,
              opacity: out,
              transform: `scale(${sp * (0.4 + 0.6 * out)}) rotate(${rot * sp}deg)`,
              filter: stickerFilter,
            }}
          />
        );
      })}
    </>
  );
};

// ---------------- subtitles ----------------
type CW = {t: string; s: number; e: number; hl: boolean};
type CP = {start: number; end: number; words: CW[]};

const Subs: React.FC<{t: number; fps: number}> = ({t, fps}) => {
  const page = (captions as CP[]).find((p) => t >= p.start - 0.02 && t <= p.end);
  if (!page) return null;
  const pin = interpolate(t, [page.start, page.start + 0.1], [0, 1], clamp);
  const pout = interpolate(t, [page.end - 0.07, page.end], [1, 0], clamp);
  return (
    <AbsoluteFill style={{top: 1335, alignItems: 'center', justifyContent: 'flex-start', opacity: Math.min(pin, pout)}}>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 22, rowGap: 6, width: 960, fontFamily: 'Mont, sans-serif', fontWeight: 800, fontSize: 80, lineHeight: 1.12, textTransform: 'uppercase'}}>
        {page.words.map((w, i) => {
          const shown = t >= w.s - 0.03;
          const f = Math.max(0, (t - (w.s - 0.03)) * fps);
          const sp = spring({frame: f, fps, config: {damping: 11, stiffness: 190, mass: 0.6}});
          return (
            <span
              key={i}
              style={{
                display: 'inline-block',
                opacity: shown ? 1 : 0,
                transform: `scale(${0.72 + 0.28 * sp}) translateY(${(1 - sp) * 16}px)`,
                color: w.hl ? '#111' : '#fff',
                background: w.hl ? '#ffe14a' : undefined,
                padding: w.hl ? '0 16px' : undefined,
                borderRadius: w.hl ? 18 : undefined,
                WebkitTextStroke: w.hl ? '0' : '11px #111',
                paintOrder: 'stroke fill',
                textShadow: w.hl ? '0 5px 0 rgba(0,0,0,0.9)' : '0 6px 0 rgba(0,0,0,0.35)',
                boxShadow: w.hl ? '0 6px 0 #111' : undefined,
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

export const Kazakh: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{backgroundColor: '#ffffff'}}>
      <style>{fontCss}</style>
      <AbsoluteFill style={{transform: `translateY(${SHIFT}px)`, mixBlendMode: 'multiply', filter: 'brightness(1.03)'}}>
        <OffthreadVideo src={staticFile('person_white.mp4')} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </AbsoluteFill>
      <Stickers t={t} fps={fps} />
      <Hook t={t} fps={fps} />
      <Subs t={t} fps={fps} />
    </AbsoluteFill>
  );
};
