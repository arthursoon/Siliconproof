import { Composition, Still } from "remotion";
import overview from "./overview-timing.json";
import walkthrough from "./walkthrough-timing.json";
import { Overview, Poster } from "./Overview";
import { Walkthrough } from "./Walkthrough";

const video = { fps: 30, width: 1920, height: 1080 };
export const Root = () => (
  <>
    <Composition id="Overview" component={Overview} durationInFrames={overview.frames} {...video} />
    <Still id="Poster" component={Poster} width={1920} height={1080} />
    <Composition id="Walkthrough" component={Walkthrough} durationInFrames={walkthrough.frames} {...video} />
  </>
);
