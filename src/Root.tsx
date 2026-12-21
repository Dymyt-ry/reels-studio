import React from 'react';
import {Composition} from 'remotion';
import {Episode, allTimelines} from './Episode';

/** One composition per episodes/*.json (after `npm run make <id>`); the composition id is the episode id. */
export const Root: React.FC = () => (
  <>
    {allTimelines.map((tl) => (
      <Composition
        key={tl.id}
        id={tl.id}
        component={Episode}
        durationInFrames={tl.totalF}
        fps={tl.fps}
        width={tl.width}
        height={tl.height}
        defaultProps={{id: tl.id, safe: false}}
      />
    ))}
  </>
);
