import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig, Freeze} from 'remotion';
import {Cutout, Extruded, Grain, Subtitles, Vid, fontCss} from './Story';

export const FRAG_DURATION = 363; // 12.1 s

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const CUT = 4.533; // shot 1 -> shot 2
const CUT_F = Math.round(CUT * 30); // 136
const D0 = CUT - 0.7; // dissolve starts (B fades in while A is still playing)
const D1 = CUT + 0.3; // dissolve done
const sine = Easing.inOut(Easing.sin);

export const SoftTitle: React.FC<{t: number}> = ({t}) => {
  const start = 0.35;
  const end = 3.75;
  if (t < start || t > end) return null;
  const inP = interpolate(t, [start, start + 1.5], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const outP = interpolate(t, [2.9, end], [0, 1], {...clamp, easing: sine});
  const drift = interpolate(t, [start, end], [0, 1], clamp);
  const opacity = inP * (1 - outP);
  const blur = (1 - inP) * 16 + outP * 12;
  const tz = interpolate(inP, [0, 1], [-450, 0]) + drift * 110;
  const tilt = 28 - 8 * drift;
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
          transform: `translateY(${(1 - inP) * 70 - outP * 30}px) translateZ(${tz}px) rotateX(${tilt}deg) rotateZ(-3deg)`,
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

export const Fragment: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const t = frame / fps;

  // --- A: shot 1 — one continuous, accelerating push-in toward the doors
  const x = interpolate(t, [0.5, D1], [0, 1], clamp);
  const scaleA = 1 + 0.95 * Math.pow(x, 2.3) + 0.04 * x; // starts almost still, glides faster
  const blurA = 7 * Math.pow(interpolate(t, [CUT - 1.3, D1], [0, 1], clamp), 2.2);

  // --- B: shot 2 — arrives slightly pushed-in and settles out
  const y = interpolate(t, [D0, D0 + 2.0], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const scaleB = 1 + 0.38 * (1 - y);
  const blurB = 8 * Math.pow(1 - interpolate(t, [D0, D0 + 1.1], [0, 1], clamp), 2);
  const mix = interpolate(t, [D0, D1], [0, 1], {...clamp, easing: sine});

  // soft bloom while the two shots overlap
  const bloom = 0.16 * Math.sin(Math.PI * mix);
  const bright = 1 + 0.1 * Math.sin(Math.PI * mix);

  const fadeIn = interpolate(t, [0, 0.6], [0, 1], clamp);
  const fadeOut = interpolate(frame, [durationInFrames - 22, durationInFrames - 1], [1, 0], clamp);
  const inTitle = t < 3.8;

  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{fontCss}</style>
      <AbsoluteFill style={{filter: `contrast(1.08) saturate(0.92) brightness(${bright})`, overflow: 'hidden'}}>
        {t < D1 + 0.05 && (
          <AbsoluteFill style={{transform: `scale(${scaleA})`, transformOrigin: '50% 60%', filter: `blur(${blurA}px)`}}>
            <Vid freezeAt={Math.min(frame, CUT_F - 1)} />
            {inTitle && <SoftTitle t={t} />}
            {inTitle && frame <= 110 && <Cutout frame={frame} />}
          </AbsoluteFill>
        )}
        {t > D0 && (
          <AbsoluteFill style={{opacity: mix, transform: `scale(${scaleB})`, transformOrigin: '58% 60%', filter: `blur(${blurB}px)`}}>
            <Vid freezeAt={Math.max(frame, CUT_F)} />
          </AbsoluteFill>
        )}
      </AbsoluteFill>

      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(20,60,80,0.35) 0%, rgba(0,0,0,0) 45%, rgba(255,150,70,0.22) 100%)', mixBlendMode: 'soft-light'}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)'}} />
      <AbsoluteFill style={{opacity: bloom, background: 'radial-gradient(ellipse at 50% 55%, rgba(255,240,220,1) 0%, rgba(255,200,140,0.7) 55%, rgba(255,150,70,0.3) 100%)', mixBlendMode: 'screen'}} />

      <Subtitles t={t} />
      <Grain frame={frame} />
      <AbsoluteFill style={{backgroundColor: '#000', opacity: 1 - fadeIn * fadeOut}} />
    </AbsoluteFill>
  );
};
