import { Composition } from 'remotion'
import { DURATION, FPS, Intro } from './Intro'

export function Root() {
  return (
    <>
      <Composition
        id="Intro"
        component={Intro}
        durationInFrames={DURATION}
        fps={FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="IntroSquare"
        component={Intro}
        durationInFrames={DURATION}
        fps={FPS}
        width={1080}
        height={1080}
      />
      <Composition
        id="IntroVertical"
        component={Intro}
        durationInFrames={DURATION}
        fps={FPS}
        width={1080}
        height={1920}
      />
    </>
  )
}
