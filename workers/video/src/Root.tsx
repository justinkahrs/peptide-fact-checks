import {Composition} from "remotion";
import {FactCheckVideo, FactCheckVideoSchema} from "./fact-check-video";
import sampleProps from "./sample-props.json";

export const RemotionRoot = () => {
  return (
    <Composition
      id="FactCheckVideo"
      component={FactCheckVideo}
      durationInFrames={900}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={sampleProps}
      schema={FactCheckVideoSchema}
    />
  );
};

