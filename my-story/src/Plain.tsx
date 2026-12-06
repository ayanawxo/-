import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {Cutout, Grain, Vid, fontCss} from './Story';
import {SoftTitle} from './Fragment';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// 12.1 s, plain cut between shots, title only: no transition effect, no subtitles
export const Plain: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const t = frame / fps;
  const fadeIn = interpolate(t, [0, 0.6], [0, 1], clamp);
  const fadeOut = interpolate(frame, [durationInFrames - 22, durationInFrames - 1], [1, 0], clamp);
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{fontCss}</style>
      <AbsoluteFill style={{filter: 'contrast(1.08) saturate(0.92)', overflow: 'hidden'}}>
        <Vid />
        {t < 3.8 && <SoftTitle t={t} />}
        {t < 3.8 && frame <= 110 && <Cutout frame={frame} />}
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(20,60,80,0.35) 0%, rgba(0,0,0,0) 45%, rgba(255,150,70,0.22) 100%)', mixBlendMode: 'soft-light'}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)'}} />
      <Grain frame={frame} />
      <AbsoluteFill style={{backgroundColor: '#000', opacity: 1 - fadeIn * fadeOut}} />
    </AbsoluteFill>
  );
};
