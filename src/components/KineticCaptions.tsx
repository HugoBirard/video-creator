import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ThemePalette } from "../themes";

export interface WordTiming {
  text: string;
  start: number;
  end: number;
}

interface KineticCaptionsProps {
  words: WordTiming[];
  theme: ThemePalette;
  position?: "top" | "bottom";
}

interface Chunk {
  words: WordTiming[];
  start: number;
  end: number;
}

function buildChunks(words: WordTiming[]): Chunk[] {
  const chunks: Chunk[] = [];
  let cur: WordTiming[] = [];
  let chars = 0;

  for (const w of words) {
    const t = w.text.trim();
    if (!t) continue;
    const exceed = cur.length >= 4 || (cur.length > 0 && chars + t.length + 1 > 24);
    const bigGap = cur.length > 0 && w.start - cur[cur.length - 1].end > 0.35;
    if (cur.length > 0 && (exceed || bigGap)) {
      chunks.push({ words: cur, start: cur[0].start, end: cur[cur.length - 1].end + 0.08 });
      cur = [];
      chars = 0;
    }
    cur.push(w);
    chars += t.length + 1;
    if (/[.!?:]$/.test(t)) {
      chunks.push({ words: cur, start: cur[0].start, end: cur[cur.length - 1].end + 0.08 });
      cur = [];
      chars = 0;
    }
  }
  if (cur.length > 0) {
    chunks.push({ words: cur, start: cur[0].start, end: cur[cur.length - 1].end + 0.1 });
  }
  return chunks;
}

/**
 * Smooth 60fps kinetic word-by-word captions matching the viral Claude / @johan.agentic style:
 * active word highlighted inside a crisp selection bounding box with corner handles + spring pop.
 */
export const KineticCaptions: React.FC<KineticCaptionsProps> = ({
  words,
  theme,
  position = "top",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const chunks = React.useMemo(() => buildChunks(words), [words]);
  const activeChunk = chunks.find((c) => t >= c.start - 0.04 && t <= c.end);
  if (!activeChunk) return null;

  let activeIdx = 0;
  for (let i = 0; i < activeChunk.words.length; i++) {
    if (t >= activeChunk.words[i].start - 0.02) activeIdx = i;
  }

  const chunkFrame = Math.max(0, Math.round((t - activeChunk.start) * fps));
  const enterSpring = spring({
    frame: chunkFrame,
    fps,
    config: { damping: 16, stiffness: 220, mass: 0.6 },
  });

  const activeWord = activeChunk.words[activeIdx];
  const wordFrame = Math.max(0, Math.round((t - activeWord.start) * fps));
  const wordPop = spring({
    frame: wordFrame,
    fps,
    config: { damping: 14, stiffness: 260, mass: 0.5 },
  });

  return (
    <div
      style={{
        position: "absolute",
        left: 64,
        right: 64,
        top: position === "top" ? 215 : undefined,
        bottom: position === "bottom" ? 310 : undefined,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
        gap: "12px 16px",
        transform: `translateY(${interpolate(enterSpring, [0, 1], [16, 0])}px)`,
        opacity: enterSpring,
        zIndex: 30,
      }}
    >
      {activeChunk.words.map((w, idx) => {
        const isActive = idx === activeIdx;
        const isUpcoming = idx > activeIdx;

        return (
          <span
            key={`${w.start}-${idx}`}
            style={{
              position: "relative",
              display: "inline-block",
              fontFamily: "'Segoe UI', 'Inter', system-ui, sans-serif",
              fontWeight: 800,
              fontSize: 54,
              lineHeight: 1.15,
              letterSpacing: "-0.02em",
              color: isActive ? theme.accentText : theme.text,
              opacity: isUpcoming ? 0.38 : 1,
              padding: isActive ? "6px 18px" : "6px 4px",
              borderRadius: 14,
              background: isActive ? theme.accent : "transparent",
              transform: isActive ? `scale(${0.94 + 0.1 * wordPop})` : "scale(1)",
              boxShadow: isActive ? `0 8px 24px ${theme.shadow}` : "none",
            }}
          >
            {w.text}
            {/* Tiny signature design-tool corner handles on active word */}
            {isActive && (
              <>
                <span style={{ position: "absolute", top: -4, left: -4, width: 8, height: 8, background: theme.cardBg, border: `2px solid ${theme.accent}`, borderRadius: 2 }} />
                <span style={{ position: "absolute", top: -4, right: -4, width: 8, height: 8, background: theme.cardBg, border: `2px solid ${theme.accent}`, borderRadius: 2 }} />
                <span style={{ position: "absolute", bottom: -4, left: -4, width: 8, height: 8, background: theme.cardBg, border: `2px solid ${theme.accent}`, borderRadius: 2 }} />
                <span style={{ position: "absolute", bottom: -4, right: -4, width: 8, height: 8, background: theme.cardBg, border: `2px solid ${theme.accent}`, borderRadius: 2 }} />
              </>
            )}
          </span>
        );
      })}
    </div>
  );
};
