import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ThemePalette } from "../themes";

export type MascotMood = "neutral" | "talking" | "happy" | "shocked" | "thinking" | "celebrate";

interface PixelMascotProps {
  theme: ThemePalette;
  mood: MascotMood;
  isSpeaking: boolean;
  size?: number;
  sceneStartFrame?: number;
}

/**
 * 60fps programmatic Pixel Mascot inspired by the viral Claude / Clawd avatar style:
 * crisp pixel-art SVG with live spring physics, natural eye blinking, expressive face moods,
 * live mouth animation synchronized with speech, and floating micro-sparkles.
 */
export const PixelMascot: React.FC<PixelMascotProps> = ({
  theme,
  mood,
  isSpeaking,
  size = 240,
  sceneStartFrame = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = Math.max(0, frame - sceneStartFrame);

  // Spring pop when scene or mood transitions
  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 11, stiffness: 170, mass: 0.7 },
  });

  // Gentle 60fps breathing + energetic talk bounce
  const talkPhase = isSpeaking ? Math.sin(frame * 0.45) : 0;
  const idleFloat = Math.sin(frame * 0.08) * 5;
  const bounceY = isSpeaking ? Math.abs(Math.sin(frame * 0.34)) * -12 : idleFloat;

  // Squash & stretch
  const scaleX = (0.85 + 0.15 * pop) * (1 + (isSpeaking ? talkPhase * 0.035 : 0));
  const scaleY = (0.85 + 0.15 * pop) * (1 - (isSpeaking ? talkPhase * 0.035 : 0));
  const tilt =
    mood === "shocked"
      ? Math.sin(frame * 0.9) * 3.5
      : mood === "celebrate"
      ? Math.sin(frame * 0.25) * 6
      : Math.sin(frame * 0.09) * 2;

  // Natural eye blink every ~3.2s (190 frames @ 60fps) for 7 frames
  const isBlinking = frame % 190 >= 183 && mood !== "shocked" && mood !== "happy" && mood !== "celebrate";

  // Mouth open state when speaking (syllabic flicker)
  const mouthOpen = isSpeaking && Math.sin(frame * 0.55) > -0.15;

  // Leg wiggle when talking or celebrating
  const leftLegY = isSpeaking || mood === "celebrate" ? (Math.sin(frame * 0.34) > 0 ? 11.4 : 12) : 12;
  const rightLegY = isSpeaking || mood === "celebrate" ? (Math.sin(frame * 0.34) < 0 ? 11.4 : 12) : 12;

  const body = theme.mascotBody;
  const shade = theme.mascotShade;
  const hi = theme.mascotHighlight;
  const eye = "#181512";

  return (
    <div
      style={{
        width: size,
        height: size,
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Floating reaction badge for shocked / thinking / celebrate */}
      {mood === "shocked" && (
        <div
          style={{
            position: "absolute",
            top: -18,
            right: -6,
            background: theme.accent,
            color: theme.accentText,
            fontFamily: "'Segoe UI', system-ui, sans-serif",
            fontWeight: 900,
            fontSize: size * 0.16,
            padding: "4px 12px",
            borderRadius: 12,
            transform: `rotate(10deg) scale(${0.95 + 0.1 * Math.sin(frame * 0.4)})`,
            boxShadow: `0 6px 16px ${theme.shadow}`,
          }}
        >
          !?
        </div>
      )}
      {mood === "thinking" && (
        <div
          style={{
            position: "absolute",
            top: -16,
            right: -4,
            background: theme.cardBg,
            color: theme.text,
            border: `2px solid ${theme.cardBorder}`,
            fontFamily: "'Segoe UI', system-ui, sans-serif",
            fontWeight: 800,
            fontSize: size * 0.15,
            padding: "3px 12px",
            borderRadius: 99,
            transform: `translateY(${Math.sin(frame * 0.12) * 4}px)`,
            boxShadow: `0 6px 14px ${theme.shadow}`,
          }}
        >
          ?
        </div>
      )}

      {/* Ground shadow that shrinks slightly as mascot jumps */}
      <div
        style={{
          position: "absolute",
          bottom: size * 0.04,
          width: size * (0.58 + bounceY * 0.006),
          height: size * 0.09,
          borderRadius: "50%",
          background: theme.shadow,
          filter: "blur(6px)",
        }}
      />

      <svg
        width={size}
        height={size}
        viewBox="0 0 18 16"
        shapeRendering="crispEdges"
        style={{
          transform: `translateY(${bounceY}px) scale(${scaleX}, ${scaleY}) rotate(${tilt}deg)`,
          transformOrigin: "center bottom",
          filter: `drop-shadow(0 10px 18px ${theme.shadow})`,
        }}
      >
        {/* Main blocky Claude/Clawd-style pixel torso */}
        <rect x="3" y="2" width="12" height="9" fill={body} />
        {/* Top bevel highlight */}
        <rect x="4" y="2" width="10" height="1" fill={hi} />
        {/* Bottom bevel shade */}
        <rect x="3" y="10" width="12" height="1" fill={shade} />

        {/* Little cute pixel arms (lift up when shocked or celebrating!) */}
        {mood === "shocked" || mood === "celebrate" ? (
          <>
            <rect x="1" y="3" width="2" height="3" fill={body} />
            <rect x="15" y="3" width="2" height="3" fill={body} />
          </>
        ) : (
          <>
            <rect x="1" y="5" width="2" height="3" fill={body} />
            <rect x="1" y="7" width="2" height="1" fill={shade} />
            <rect x="15" y="5" width="2" height="3" fill={body} />
            <rect x="15" y="7" width="2" height="1" fill={shade} />
          </>
        )}

        {/* Four stubby adorable pixel feet (classic Clawd silhouette!) */}
        <rect x="4" y={leftLegY - 1} width="1.6" height="2.4" fill={shade} />
        <rect x="6.6" y={rightLegY - 1} width="1.6" height="2.4" fill={shade} />
        <rect x="9.8" y={leftLegY - 1} width="1.6" height="2.4" fill={shade} />
        <rect x="12.4" y={rightLegY - 1} width="1.6" height="2.4" fill={shade} />

        {/* EYES */}
        {isBlinking ? (
          <>
            <rect x="5" y="5.7" width="2" height="0.6" fill={eye} />
            <rect x="11" y="5.7" width="2" height="0.6" fill={eye} />
          </>
        ) : mood === "happy" || mood === "celebrate" ? (
          <>
            {/* Joyful ^ ^ pixel eyes */}
            <rect x="5" y="5.2" width="0.8" height="0.8" fill={eye} />
            <rect x="5.8" y="4.5" width="0.8" height="0.8" fill={eye} />
            <rect x="6.6" y="5.2" width="0.8" height="0.8" fill={eye} />

            <rect x="10.6" y="5.2" width="0.8" height="0.8" fill={eye} />
            <rect x="11.4" y="4.5" width="0.8" height="0.8" fill={eye} />
            <rect x="12.2" y="5.2" width="0.8" height="0.8" fill={eye} />
          </>
        ) : mood === "shocked" ? (
          <>
            {/* Wide shocked O O eyes with white gleam */}
            <rect x="4.8" y="4.2" width="2.4" height="2.4" fill="#FFFFFF" />
            <rect x="5.5" y="4.9" width="1.1" height="1.1" fill={eye} />
            <rect x="10.8" y="4.2" width="2.4" height="2.4" fill="#FFFFFF" />
            <rect x="11.5" y="4.9" width="1.1" height="1.1" fill={eye} />
          </>
        ) : mood === "thinking" ? (
          <>
            {/* Skeptical - - eyes */}
            <rect x="5" y="5.2" width="2.2" height="0.9" fill={eye} />
            <rect x="10.8" y="4.8" width="2.2" height="0.9" fill={eye} />
          </>
        ) : (
          <>
            {/* Classic cute tall pixel eyes with tiny white highlight */}
            <rect x="5.2" y="4.6" width="1.6" height="2.2" fill={eye} />
            <rect x="5.3" y="4.7" width="0.5" height="0.5" fill="#FFFFFF" />
            <rect x="11.2" y="4.6" width="1.6" height="2.2" fill={eye} />
            <rect x="11.3" y="4.7" width="0.5" height="0.5" fill="#FFFFFF" />
          </>
        )}

        {/* MOUTH (live animated lip-sync!) */}
        {mood === "shocked" ? (
          <rect x="8.1" y="7.6" width="1.8" height="1.7" fill={eye} />
        ) : mouthOpen ? (
          <>
            <rect x="7.6" y="7.8" width="2.8" height="1.4" fill={eye} />
            <rect x="8.2" y="8.5" width="1.6" height="0.6" fill="#FF8FA3" />
          </>
        ) : (
          <rect x="7.8" y="8.1" width="2.4" height="0.6" fill={eye} />
        )}

        {/* Cute subtle pixel blush cheeks when happy */}
        {(mood === "happy" || mood === "celebrate") && (
          <>
            <rect x="3.8" y="6.8" width="1.2" height="0.8" fill="#FF9E9E" opacity="0.7" />
            <rect x="13" y="6.8" width="1.2" height="0.8" fill="#FF9E9E" opacity="0.7" />
          </>
        )}
      </svg>
    </div>
  );
};
