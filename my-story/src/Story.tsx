import React from 'react';
import {
  AbsoluteFill,
  Easing,
  OffthreadVideo,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export const FPS = 30;
export const DURATION = 1657; // 55.23s

// Main shot changes in the source video (seconds)
const HERO_CUT = 4.533; // shot 1 (university steps) -> shot 2 (cafe)
const SOFT_CUTS = [12.1, 14.333, 16.433, 19.2, 23.233, 27.2, 31.233, 35.233, 39.233];

const fontCss = `
@font-face{font-family:'PlayfairI';font-weight:700;font-style:italic;
  src:url(${staticFile('playfair-display-cyrillic-700-italic.woff2')}) format('woff2');
  unicode-range:U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116;}
@font-face{font-family:'PlayfairI';font-weight:700;font-style:italic;
  src:url(${staticFile('playfair-display-latin-700-italic.woff2')}) format('woff2');
  unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;}
`;

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

type Fx = {scale: number; blur: number; bright: number; flash: number; shiftY: number};

function videoFx(t: number): Fx {
  const fx: Fx = {scale: 1, blur: 0, bright: 1, flash: 0, shiftY: 0};

  // ---- Hero transition: push through the doors -> warm light burst -> settle in cafe
  const dt = t - HERO_CUT;
  if (dt > -1.0 && dt < 0) {
    const p = interpolate(dt, [-1.0, 0], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
    fx.scale = 1 + 0.55 * p;
    fx.blur = 16 * p;
    fx.bright = 1 + 0.5 * p;
    fx.shiftY = -60 * p;
    fx.flash = interpolate(dt, [-0.3, 0], [0, 0.95], clamp);
  } else if (dt >= 0 && dt < 1.1) {
    const p = interpolate(dt, [0, 1.1], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
    fx.scale = 1.4 - 0.4 * p;
    fx.blur = 14 * (1 - p);
    fx.bright = 1.45 - 0.45 * p;
    fx.shiftY = 40 * (1 - p);
    fx.flash = interpolate(dt, [0, 0.6], [0.95, 0], {...clamp, easing: Easing.out(Easing.quad)});
  }

  // ---- Soft cuts: quick zoom punch with a breath of light
  for (const c of SOFT_CUTS) {
    const d = t - c;
    if (d > -0.22 && d < 0) {
      const p = interpolate(d, [-0.22, 0], [0, 1], {...clamp, easing: Easing.in(Easing.quad)});
      fx.scale = 1 + 0.14 * p;
      fx.blur = 7 * p;
      fx.flash = Math.max(fx.flash, 0.35 * p);
    } else if (d >= 0 && d < 0.4) {
      const p = interpolate(d, [0, 0.4], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
      fx.scale = 1.12 - 0.12 * p;
      fx.blur = 6 * (1 - p);
      fx.flash = Math.max(fx.flash, 0.35 * (1 - p));
    }
  }
  return fx;
}

const Title: React.FC<{t: number}> = ({t}) => {
  const start = 0.35;
  const end = 3.95;
  if (t < start || t > end) return null;
  const inP = interpolate(t, [start, start + 1.3], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const outP = interpolate(t, [end - 0.7, end], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
  const opacity = inP * (1 - outP);
  const blur = 22 * (1 - inP) + 14 * outP;
  const spacing = interpolate(t, [start, end], [0.14, 0.03], clamp);
  const scale = interpolate(t, [start, end], [0.95, 1.03], clamp);
  const lineW = interpolate(t, [start + 0.5, start + 1.8], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)}) * (1 - outP);
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 380}}>
      <div
        style={{
          opacity,
          filter: `blur(${blur}px)`,
          transform: `scale(${scale}) skewX(-6deg)`,
          fontFamily: 'PlayfairI, serif',
          fontStyle: 'italic',
          fontWeight: 700,
          fontSize: 158,
          lineHeight: 1,
          color: '#fff7ea',
          letterSpacing: `${spacing}em`,
          textAlign: 'center',
          textShadow: '0 6px 40px rgba(0,0,0,0.55), 0 0 60px rgba(255,200,130,0.35)',
          whiteSpace: 'pre-line',
        }}
      >
        {'Моя\nИстория'}
      </div>
      <div
        style={{
          marginTop: 40,
          height: 3,
          width: 520 * lineW,
          background: 'linear-gradient(90deg, transparent, #f2cf9a, transparent)',
          opacity: opacity,
        }}
      />
    </AbsoluteFill>
  );
};

const Grain: React.FC<{frame: number}> = ({frame}) => (
  <AbsoluteFill style={{mixBlendMode: 'overlay', opacity: 0.16, pointerEvents: 'none'}}>
    <svg width="1080" height="1920" viewBox="0 0 540 960" preserveAspectRatio="none">
      <filter id="g">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={frame % 24} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="540" height="960" filter="url(#g)" />
    </svg>
  </AbsoluteFill>
);

export const Story: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const t = frame / fps;
  const fx = videoFx(t);

  const fadeIn = interpolate(t, [0, 0.5], [0, 1], clamp);
  const fadeOut = interpolate(frame, [durationInFrames - 20, durationInFrames - 1], [1, 0], clamp);

  // flash geometry: warm light leak + anamorphic streak
  const flashWarm = fx.flash;

  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{fontCss}</style>
      <AbsoluteFill
        style={{
          transform: `translateY(${fx.shiftY}px) scale(${fx.scale})`,
          filter: `blur(${fx.blur}px) brightness(${fx.bright}) contrast(1.08) saturate(0.92)`,
        }}
      >
        <OffthreadVideo src={staticFile('proxy.mp4')} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </AbsoluteFill>

      {/* cinematic grade: teal shadows / warm highlights */}
      <AbsoluteFill
        style={{
          background: 'linear-gradient(180deg, rgba(20,60,80,0.35) 0%, rgba(0,0,0,0) 45%, rgba(255,150,70,0.22) 100%)',
          mixBlendMode: 'soft-light',
        }}
      />
      {/* vignette */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)'}} />
      {/* title legibility gradient */}
      {t < 4.2 && (
        <AbsoluteFill
          style={{
            background: 'linear-gradient(0deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 55%)',
            opacity: interpolate(t, [0, 0.8, 3.4, 4.1], [0, 1, 1, 0], clamp),
          }}
        />
      )}
      <Title t={t} />

      {/* light burst */}
      <AbsoluteFill
        style={{
          opacity: flashWarm,
          background:
            'radial-gradient(ellipse at 50% 55%, rgba(255,244,225,1) 0%, rgba(255,205,140,0.9) 40%, rgba(255,150,70,0.55) 100%)',
          mixBlendMode: 'screen',
        }}
      />
      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: Math.min(1, flashWarm * 1.2)}}>
        <div
          style={{
            width: 1080,
            height: 6,
            transform: `scaleX(${0.3 + flashWarm * 1.2})`,
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.95), transparent)',
            boxShadow: '0 0 40px 12px rgba(255,210,150,0.7)',
          }}
        />
      </AbsoluteFill>

      <Grain frame={frame} />
      <AbsoluteFill style={{backgroundColor: '#000', opacity: 1 - fadeIn * fadeOut}} />
    </AbsoluteFill>
  );
};
