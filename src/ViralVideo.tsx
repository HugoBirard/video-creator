import React from "react";
import { AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { THEMES } from "./themes";
import { MascotMood, PixelMascot } from "./components/PixelMascot";
import { KineticCaptions, WordTiming } from "./components/KineticCaptions";
import { MotionVisual, VisualSpec } from "./components/MotionVisuals";

export interface EpisodeScene {
  id: string;
  start: number;
  end: number;
  mood: MascotMood;
  headline?: string;
  visual: VisualSpec;
}

export interface EpisodeData {
  episodeId: string;
  brand: string;
  themeId: string;
  audioFile: string;
  durationSec: number;
  captionPosition?: "top" | "bottom";
  showMascot?: boolean;
  scenes: EpisodeScene[];
  words: WordTiming[];
}

export const ViralVideo: React.FC<{ data: EpisodeData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;

  const theme = THEMES[data.themeId] ?? THEMES.claudeCream;

  // Locate active scene
  let sceneIdx = 0;
  for (let i = 0; i < data.scenes.length; i++) {
    if (t >= data.scenes[i].start) sceneIdx = i;
  }
  const scene = data.scenes[sceneIdx];
  const sceneStartFrame = Math.round(scene.start * fps);
  const sceneDurFrames = Math.max(1, Math.round((scene.end - scene.start) * fps));
  const localFrame = Math.max(0, frame - sceneStartFrame);

  // Determine if voice is actively speaking on this frame for pixel mascot lip-sync
  const isSpeaking = data.words.some((w) => t >= w.start - 0.03 && t <= w.end + 0.03);

  const headlineSpring = spring({
    frame: localFrame,
    fps,
    config: { damping: 15, stiffness: 170 },
  });

  const overallProgress = Math.min(1, frame / Math.max(1, durationInFrames - 1));

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.bg,
        backgroundImage: `radial-gradient(${theme.dotColor} 2px, transparent 2px)`,
        backgroundSize: "32px 32px",
        fontFamily: "'Segoe UI', 'Inter', system-ui, sans-serif",
        overflow: "hidden",
      }}
    >
      {/* Master audio track */}
      {data.audioFile && <Audio src={staticFile(data.audioFile)} />}

      {/* Subtle warm ambient glow behind center stage */}
      <div
        style={{
          position: "absolute",
          top: 460,
          left: "50%",
          width: 920,
          height: 920,
          marginLeft: -460,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${theme.accentSoft} 0%, transparent 70%)`,
          transform: `scale(${1 + Math.sin(frame * 0.03) * 0.05})`,
        }}
      />

      {/* Top thin progress bar */}
      <div style={{ position: "absolute", top: 76, left: 64, right: 64, height: 6, background: theme.cardBorder, borderRadius: 99 }}>
        <div style={{ width: `${overallProgress * 100}%`, height: "100%", background: theme.accent, borderRadius: 99 }} />
      </div>

      {/* Top HUD: Brand pill + Step counter */}
      <div
        style={{
          position: "absolute",
          top: 108,
          left: 64,
          right: 64,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          zIndex: 25,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            background: theme.cardBg,
            border: `2px solid ${theme.cardBorder}`,
            padding: "10px 22px",
            borderRadius: 99,
            boxShadow: `0 6px 18px ${theme.shadow}`,
          }}
        >
          <span style={{ width: 12, height: 12, borderRadius: "50%", background: theme.accent }} />
          <span style={{ fontSize: 24, fontWeight: 800, color: theme.text, letterSpacing: "0.04em" }}>
            {data.brand.toUpperCase()}
          </span>
        </div>

        <div
          style={{
            background: theme.cardBg,
            border: `2px solid ${theme.cardBorder}`,
            padding: "10px 22px",
            borderRadius: 99,
            fontSize: 24,
            fontWeight: 800,
            color: theme.textMuted,
            boxShadow: `0 6px 18px ${theme.shadow}`,
          }}
        >
          <span style={{ color: theme.accent }}>{String(sceneIdx + 1).padStart(2, "0")}</span> /{" "}
          {String(data.scenes.length).padStart(2, "0")}
        </div>
      </div>

      {/* Kinetic Word-by-Word Captions (top safe area, never overlapping visual card!) */}
      <KineticCaptions words={data.words} theme={theme} position={data.captionPosition ?? "top"} />

      {/* Center Stage: Sleek 60fps Motion Graphics Visual */}
      <div
        style={{
          position: "absolute",
          top: 470,
          left: 0,
          right: 0,
          height: 820,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 15,
        }}
      >
        {scene.headline && (
          <div
            style={{
              marginBottom: 28,
              fontSize: 34,
              fontWeight: 800,
              color: theme.textMuted,
              letterSpacing: "0.02em",
              opacity: headlineSpring,
              transform: `translateY(${interpolate(headlineSpring, [0, 1], [16, 0])}px)`,
            }}
          >
            {scene.headline}
          </div>
        )}
        <MotionVisual
          spec={scene.visual}
          theme={theme}
          localFrame={localFrame}
          durationFrames={sceneDurFrames}
        />
      </div>

      {/* Bottom-Right Signature Animated Pixel Mascot (toggleable per style!) */}
      {data.showMascot !== false && (
        <div
          style={{
            position: "absolute",
            bottom: 165,
            right: 68,
            zIndex: 40,
          }}
        >
          <PixelMascot
            theme={theme}
            mood={scene.mood}
            isSpeaking={isSpeaking}
            size={285}
            sceneStartFrame={sceneStartFrame}
          />
        </div>
      )}

      {/* Bottom-Left Subtle Episode Tag */}
      <div
        style={{
          position: "absolute",
          bottom: 215,
          left: 68,
          display: "flex",
          alignItems: "center",
          gap: 12,
          background: theme.cardBg,
          border: `2px solid ${theme.cardBorder}`,
          padding: "14px 24px",
          borderRadius: 20,
          boxShadow: `0 10px 24px ${theme.shadow}`,
          zIndex: 25,
        }}
      >
        <span style={{ fontSize: 24, fontWeight: 800, color: theme.accent }}>
          {sceneIdx + 1} / {data.scenes.length}
        </span>
        <span style={{ fontSize: 22, fontWeight: 700, color: theme.textMuted }}>
          {scene.headline ?? data.brand}
        </span>
      </div>
    </AbsoluteFill>
  );
};
