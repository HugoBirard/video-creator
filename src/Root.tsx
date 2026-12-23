import React from "react";
import { Composition } from "remotion";
import { ViralVideo, EpisodeData } from "./ViralVideo";
import episodeJson from "./data/current_episode.json";

const data = episodeJson as unknown as EpisodeData;
const FPS = 60;
const durationInFrames = Math.max(60, Math.ceil((data.durationSec || 30) * FPS));

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="ViralShort"
      component={ViralVideo}
      durationInFrames={durationInFrames}
      fps={FPS}
      width={1080}
      height={1920}
      defaultProps={{ data }}
    />
  );
};
