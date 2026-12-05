import { Composition } from 'remotion';
import { SsmProductDemo, SsmShortDemo } from './SsmProductDemo';

export function RemotionRoot() {
  return (
    <>
      <Composition
        id="SsmProductDemo"
        component={SsmProductDemo}
        durationInFrames={4500}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="SsmShortDemo"
        component={SsmShortDemo}
        durationInFrames={1350}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
}
