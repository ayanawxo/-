import React from 'react';
import {Composition} from 'remotion';
import {Story, FPS, DURATION} from './Story';
import {Fragment, FRAG_DURATION} from './Fragment';
import {Plain} from './Plain';
import {Kazakh, KZ_DURATION} from './kz/Kazakh';

export const Root: React.FC = () => (
  <>
  <Composition
    id="Story"
    component={Story}
    durationInFrames={DURATION}
    fps={FPS}
    width={1080}
    height={1920}
  />
  <Composition id="Fragment" component={Fragment} durationInFrames={FRAG_DURATION} fps={FPS} width={1080} height={1920} />
  <Composition id="Plain" component={Plain} durationInFrames={FRAG_DURATION} fps={FPS} width={1080} height={1920} />
  <Composition id="Kazakh" component={Kazakh} durationInFrames={KZ_DURATION} fps={FPS} width={1080} height={1920} />
  </>
);
