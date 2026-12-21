import { Audio, Video } from "@remotion/media";
import { Sequence } from "remotion";
import { boomFrames } from "@/lib/reel-timeline";
import { ChoiceComposition } from "./choice-composition";
import { MessageComposition, type ReelProps } from "./reel-composition";

export function ReelComposition(props: ReelProps) {
  const { choice, voices, background, boomVolume, timeline } = props;
  if (choice) return <ChoiceComposition {...choice} images={props.images} voices={voices} />;
  return (
    <MessageComposition {...props} backdrop={
      background && <Video src={background.src} muted loop objectFit="fill" style={{
        position: "absolute", width: background.width, height: background.height, left: background.left, top: background.top,
      }} />
    } soundtrack={<>
      {boomVolume > 0 && timeline.booms.map(from => <Sequence key={from} from={from} durationInFrames={boomFrames} layout="none">
        <Audio src="/audio/vine_boom.mp3" volume={boomVolume} />
      </Sequence>)}
      {timeline.narration.map(cue => voices[cue.assetId] && (
        <Sequence key={cue.from} from={cue.from} durationInFrames={cue.frames} layout="none">
          <Audio src={voices[cue.assetId]} trimAfter={cue.trimAfter} />
        </Sequence>
      ))}
    </>} />
  );
}
