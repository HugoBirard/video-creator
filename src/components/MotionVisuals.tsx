import React from "react";
import { Img, OffthreadVideo, interpolate, spring, staticFile, useVideoConfig } from "remotion";
import { ThemePalette } from "../themes";

export interface VisualSpec {
  type:
    | "boarding_pass"
    | "counter"
    | "flight_map"
    | "bar_compare"
    | "notifications"
    | "verdict"
    | "mini_city"
    | "nate_glass_3d"
    | "ps2_cutscene"
    | "video_clip"
    | "photo_card";
  props?: Record<string, any>;
}

interface MotionVisualProps {
  spec: VisualSpec;
  theme: ThemePalette;
  localFrame: number;
  durationFrames: number;
}

export const MotionVisual: React.FC<MotionVisualProps> = ({
  spec,
  theme,
  localFrame,
  durationFrames,
}) => {
  const { fps } = useVideoConfig();
  const enter = spring({
    frame: localFrame,
    fps,
    config: { damping: 14, stiffness: 120, mass: 0.9 },
  });

  const p = spec.props ?? {};

  // -------------------------------------------------------------------------
  // 1. 3D VIP BOARDING PASS CARD (Claude / Apple Tactile UI Style)
  // -------------------------------------------------------------------------
  if (spec.type === "boarding_pass") {
    const floatY = Math.sin(localFrame * 0.06) * 8;
    const tiltY = Math.sin(localFrame * 0.04) * 6;
    const glintX = interpolate(localFrame % 150, [0, 150], [-300, 1100]);

    return (
      <div
        style={{
          perspective: 1200,
          transform: `translateY(${interpolate(enter, [0, 1], [120, 0]) + floatY}px) scale(${0.86 + 0.14 * enter})`,
          opacity: enter,
        }}
      >
        <div
          style={{
            width: 860,
            borderRadius: 34,
            background: "linear-gradient(135deg, #1E1C1A 0%, #2D2926 55%, #191715 100%)",
            border: "2px solid #D9A757",
            padding: "44px 48px",
            color: "#FAF6EE",
            boxShadow: `0 32px 70px ${theme.shadow}`,
            transform: `rotateY(${tiltY}deg) rotateX(4deg)`,
            position: "relative",
            overflow: "hidden",
            fontFamily: "'Segoe UI', system-ui, sans-serif",
          }}
        >
          {/* Animated metallic light sheen */}
          <div
            style={{
              position: "absolute",
              top: -80,
              left: glintX,
              width: 160,
              height: 700,
              background: "linear-gradient(90deg, transparent, rgba(255,220,140,0.18), transparent)",
              transform: "rotate(22deg)",
            }}
          />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
            <span style={{ fontSize: 24, fontWeight: 700, letterSpacing: "0.14em", color: "#E8C170" }}>
              {p.airline ?? "AMERICAN AIRLINES"}
            </span>
            <span
              style={{
                background: theme.accent,
                color: "#FFF",
                fontWeight: 800,
                fontSize: 22,
                padding: "8px 18px",
                borderRadius: 99,
              }}
            >
              {p.year ?? "1987"}
            </span>
          </div>

          <div style={{ fontSize: 58, fontWeight: 900, letterSpacing: "-0.02em", marginBottom: 10 }}>
            {p.title ?? "AAirpass À VIE"}
          </div>
          <div style={{ fontSize: 28, color: "#CFC6B8", marginBottom: 38 }}>
            {p.subtitle ?? "Vols illimités en 1re Classe • Monde entier"}
          </div>

          <div
            style={{
              borderTop: "2px dashed rgba(255,255,255,0.18)",
              paddingTop: 28,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
            }}
          >
            <div>
              <div style={{ fontSize: 20, color: "#9C9488", letterSpacing: "0.08em" }}>PRIX UNIQUE</div>
              <div style={{ fontSize: 54, fontWeight: 900, color: "#F5C45E" }}>{p.price ?? "250 000 $"}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 20, color: "#9C9488", letterSpacing: "0.08em" }}>TITULAIRE</div>
              <div style={{ fontSize: 30, fontWeight: 700 }}>{p.holder ?? "S. ROTHSTEIN"}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 2. ROLLING ANIMATED COUNTER CARD
  // -------------------------------------------------------------------------
  if (spec.type === "counter") {
    const targetVal = Number(p.target ?? 10000);
    const prog = interpolate(localFrame, [8, Math.min(95, durationFrames - 10)], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const eased = 1 - Math.pow(1 - prog, 3);
    const currentVal = Math.round(targetVal * eased);
    const formatted = currentVal.toLocaleString("fr-FR").replace(/\u202f/g, " ");

    return (
      <div
        style={{
          width: 860,
          background: theme.cardBg,
          border: `3px solid ${theme.cardBorder}`,
          borderRadius: 36,
          padding: "56px 48px",
          textAlign: "center",
          boxShadow: `0 26px 60px ${theme.shadow}`,
          transform: `translateY(${interpolate(enter, [0, 1], [90, 0])}px) scale(${0.9 + 0.1 * enter})`,
          opacity: enter,
          fontFamily: "'Segoe UI', system-ui, sans-serif",
        }}
      >
        <div
          style={{
            display: "inline-block",
            background: theme.accentSoft,
            color: theme.accent,
            fontWeight: 800,
            fontSize: 26,
            padding: "8px 22px",
            borderRadius: 99,
            marginBottom: 24,
            letterSpacing: "0.06em",
          }}
        >
          {p.badge ?? "RECORD ABSOLU"}
        </div>
        <div
          style={{
            fontSize: 108,
            fontWeight: 900,
            color: theme.text,
            letterSpacing: "-0.03em",
            lineHeight: 1.05,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {p.prefix ?? ""}
          {formatted}
          {p.suffix ?? ""}
        </div>
        <div style={{ fontSize: 34, fontWeight: 700, color: theme.textMuted, marginTop: 18 }}>
          {p.label ?? "vols en première classe"}
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 3. ANIMATED FLIGHT RADAR MAP (Curved SVG arcs drawing smoothly)
  // -------------------------------------------------------------------------
  if (spec.type === "flight_map") {
    const routes = [
      { to: [720, 145], name: "LONDRES", delay: 8 },
      { to: [765, 225], name: "PARIS", delay: 24 },
      { to: [810, 355], name: "TOKYO", delay: 40 },
      { to: [255, 390], name: "MIAMI", delay: 56 },
    ];
    const origin = [180, 220];

    return (
      <div
        style={{
          width: 880,
          background: theme.cardBg,
          border: `3px solid ${theme.cardBorder}`,
          borderRadius: 36,
          padding: 32,
          boxShadow: `0 26px 60px ${theme.shadow}`,
          transform: `scale(${0.92 + 0.08 * enter})`,
          opacity: enter,
          fontFamily: "'Segoe UI', system-ui, sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, padding: "0 10px" }}>
          <span style={{ fontSize: 24, fontWeight: 800, color: theme.accent }}>✈ TRAJETS EN 21 ANS</span>
          <span style={{ fontSize: 24, fontWeight: 700, color: theme.textMuted }}>~4 VOLS / SEMAINE</span>
        </div>
        <svg width="816" height="450" viewBox="0 0 880 460" style={{ background: theme.bgSecondary, borderRadius: 24 }}>
          {/* Subtle coordinate grid */}
          {[110, 220, 330].map((y) => (
            <line key={y} x1="0" y1={y} x2="880" y2={y} stroke={theme.dotColor} strokeWidth="2" />
          ))}
          {[220, 440, 660].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="460" stroke={theme.dotColor} strokeWidth="2" />
          ))}

          {routes.map((r, i) => {
            const pRoute = interpolate(localFrame, [r.delay, r.delay + 52], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            const cx = (origin[0] + r.to[0]) / 2;
            const cy = Math.min(origin[1], r.to[1]) - 95;
            const pathD = `M ${origin[0]} ${origin[1]} Q ${cx} ${cy} ${r.to[0]} ${r.to[1]}`;
            return (
              <g key={i}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={theme.accent}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray="900"
                  strokeDashoffset={900 * (1 - pRoute)}
                />
                {pRoute > 0.75 && (
                  <>
                    <circle cx={r.to[0]} cy={r.to[1]} r="11" fill={theme.secondaryAccent} />
                    <text
                      x={r.to[0] - 52}
                      y={r.to[1] - 20}
                      fill={theme.text}
                      fontSize="22"
                      fontWeight="800"
                      fontFamily="Segoe UI, sans-serif"
                    >
                      {r.name}
                    </text>
                  </>
                )}
              </g>
            );
          })}

          {/* Origin hub: Chicago */}
          <circle cx={origin[0]} cy={origin[1]} r={16 + Math.sin(localFrame * 0.15) * 4} fill={theme.accentSoft} />
          <circle cx={origin[0]} cy={origin[1]} r="12" fill={theme.accent} />
          <text x={origin[0] - 58} y={origin[1] + 42} fill={theme.text} fontSize="24" fontWeight="900" fontFamily="Segoe UI, sans-serif">
            CHICAGO
          </text>
        </svg>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 4. ANIMATED BAR CHART COMPARISON (Paid vs Real Cost)
  // -------------------------------------------------------------------------
  if (spec.type === "bar_compare") {
    const b1 = spring({ frame: Math.max(0, localFrame - 6), fps, config: { damping: 14, stiffness: 120 } });
    const b2 = spring({ frame: Math.max(0, localFrame - 24), fps, config: { damping: 12, stiffness: 100 } });

    return (
      <div
        style={{
          width: 860,
          background: theme.cardBg,
          border: `3px solid ${theme.cardBorder}`,
          borderRadius: 36,
          padding: "44px 48px",
          boxShadow: `0 26px 60px ${theme.shadow}`,
          opacity: enter,
          fontFamily: "'Segoe UI', system-ui, sans-serif",
        }}
      >
        <div style={{ fontSize: 28, fontWeight: 800, color: theme.textMuted, marginBottom: 46, textAlign: "center" }}>
          {p.title ?? "L'ERREUR LA PLUS CHÈRE DE L'AVIATION"}
        </div>
        <div style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end", height: 395, paddingBottom: 12 }}>
          {/* Bar 1: Paid */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 260 }}>
            <div style={{ fontSize: 36, fontWeight: 900, color: theme.text, marginBottom: 12 }}>
              {p.leftVal ?? "250 000 $"}
            </div>
            <div
              style={{
                width: 170,
                height: Math.max(24, 52 * b1),
                background: theme.secondaryAccent,
                borderRadius: "18px 18px 8px 8px",
              }}
            />
            <div style={{ fontSize: 26, fontWeight: 700, color: theme.textMuted, marginTop: 16 }}>
              {p.leftLabel ?? "Ce qu'il a payé"}
            </div>
          </div>

          {/* Bar 2: Cost */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 280, position: "relative" }}>
            <div
              style={{
                background: theme.accent,
                color: theme.accentText,
                fontWeight: 900,
                fontSize: 24,
                padding: "6px 18px",
                borderRadius: 99,
                marginBottom: 8,
                transform: `scale(${b2})`,
              }}
            >
              {p.multiplier ?? "×84 PLUS CHER"}
            </div>
            <div style={{ fontSize: 42, fontWeight: 900, color: theme.accent, marginBottom: 10 }}>
              {p.rightVal ?? "21 000 000 $"}
            </div>
            <div
              style={{
                width: 170,
                height: Math.max(24, 215 * b2),
                background: theme.accent,
                borderRadius: "18px 18px 8px 8px",
                boxShadow: `0 12px 30px ${theme.accentSoft}`,
              }}
            />
            <div style={{ fontSize: 26, fontWeight: 700, color: theme.textMuted, marginTop: 16 }}>
              {p.rightLabel ?? "Coût réel"}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 5. SLEEK UI NOTIFICATION / ALERT STACK
  // -------------------------------------------------------------------------
  if (spec.type === "notifications") {
    const items: Array<{ icon: string; title: string; body: string; tag?: string }> = p.items ?? [
      { icon: "✈️", title: "Aéroport Chicago O'Hare", body: "Décembre 2008 — Embarquement bloqué", tag: "URGENT" },
      { icon: "🛑", title: "AAirpass RÉVOQUÉ", body: "Lettre officielle remise en main propre", tag: "FIN" },
      { icon: "🧳", title: "Motif invoqué", body: "Réservations fictives « Bag Rothstein »", tag: "AUDIT" },
    ];

    return (
      <div style={{ width: 860, display: "flex", flexDirection: "column", gap: 22, fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
        {items.map((it, idx) => {
          const sp = spring({
            frame: Math.max(0, localFrame - idx * 18),
            fps,
            config: { damping: 14, stiffness: 150 },
          });
          return (
            <div
              key={idx}
              style={{
                background: theme.cardBg,
                border: `3px solid ${idx === 1 ? theme.accent : theme.cardBorder}`,
                borderRadius: 28,
                padding: "28px 34px",
                display: "flex",
                alignItems: "center",
                gap: 24,
                boxShadow: `0 18px 40px ${theme.shadow}`,
                transform: `translateY(${interpolate(sp, [0, 1], [65, 0])}px) scale(${0.92 + 0.08 * sp})`,
                opacity: sp,
              }}
            >
              <div
                style={{
                  width: 74,
                  height: 74,
                  borderRadius: 20,
                  background: theme.bgSecondary,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 38,
                  flexShrink: 0,
                }}
              >
                {it.icon}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <span style={{ fontSize: 32, fontWeight: 900, color: theme.text }}>{it.title}</span>
                  {it.tag && (
                    <span
                      style={{
                        background: idx === 1 ? theme.accent : theme.accentSoft,
                        color: idx === 1 ? theme.accentText : theme.accent,
                        fontWeight: 800,
                        fontSize: 18,
                        padding: "4px 14px",
                        borderRadius: 99,
                      }}
                    >
                      {it.tag}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 26, color: theme.textMuted, fontWeight: 600 }}>{it.body}</div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 6. VIRAL COMMENT VERDICT CARDS ([1] vs [2])
  // -------------------------------------------------------------------------
  if (spec.type === "verdict") {
    const s1 = spring({ frame: Math.max(0, localFrame - 6), fps, config: { damping: 12, stiffness: 160 } });
    const s2 = spring({ frame: Math.max(0, localFrame - 20), fps, config: { damping: 12, stiffness: 160 } });
    return (
      <div style={{ width: 880, display: "flex", gap: 28, fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
        {[
          { num: "1", title: p.opt1 ?? "GÉNIE", desc: p.desc1 ?? "Il a juste utilisé les règles du contrat", sp: s1, col: theme.secondaryAccent },
          { num: "2", title: p.opt2 ?? "ABUS TOTAL", desc: p.desc2 ?? "La compagnie avait raison d'annuler", sp: s2, col: theme.accent },
        ].map((opt, idx) => (
          <div
            key={idx}
            style={{
              flex: 1,
              background: theme.cardBg,
              border: `4px solid ${opt.col}`,
              borderRadius: 32,
              padding: "38px 30px",
              textAlign: "center",
              boxShadow: `0 22px 48px ${theme.shadow}`,
              transform: `translateY(${interpolate(opt.sp, [0, 1], [80, 0])}px) scale(${0.9 + 0.1 * opt.sp})`,
              opacity: opt.sp,
            }}
          >
            <div
              style={{
                width: 78,
                height: 78,
                borderRadius: 24,
                background: opt.col,
                color: "#FFFFFF",
                fontSize: 44,
                fontWeight: 900,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 20px",
              }}
            >
              {opt.num}
            </div>
            <div style={{ fontSize: 38, fontWeight: 900, color: theme.text, marginBottom: 12 }}>{opt.title}</div>
            <div style={{ fontSize: 24, color: theme.textMuted, fontWeight: 600, lineHeight: 1.35 }}>{opt.desc}</div>
          </div>
        ))}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 7. TEMPLATE 2: "IN MY CITY" 3D ISOMETRIC TOY-BLOCK MINIATURE TOWN
  // -------------------------------------------------------------------------
  if (spec.type === "mini_city") {
    const buildings = [
      { x: 180, y: 310, w: 95, h: 165, top: "#FFD166", left: "#F4A261", right: "#E76F51", delay: 4 },
      { x: 315, y: 270, w: 110, h: 220, top: "#72EFDD", left: "#48BFE3", right: "#5390D9", delay: 12 },
      { x: 470, y: 295, w: 100, h: 185, top: "#FF9F9F", left: "#FF6B6B", right: "#D64550", delay: 20 },
      { x: 615, y: 330, w: 95, h: 145, top: "#B8F2E6", left: "#56CFE1", right: "#4EA8DE", delay: 28 },
    ];
    const walkerX = interpolate(localFrame, [0, durationFrames], [150, 720]);
    const walkerBob = Math.abs(Math.sin(localFrame * 0.25)) * -10;

    return (
      <div
        style={{
          width: 880,
          background: theme.cardBg,
          border: `3px solid ${theme.cardBorder}`,
          borderRadius: 36,
          padding: 28,
          boxShadow: `0 26px 60px ${theme.shadow}`,
          opacity: enter,
          fontFamily: "'Segoe UI', system-ui, sans-serif",
        }}
      >
        <div
          style={{
            background: theme.accent,
            color: theme.accentText,
            fontWeight: 900,
            fontSize: 28,
            padding: "12px 24px",
            borderRadius: 18,
            textAlign: "center",
            marginBottom: 18,
          }}
        >
          {p.rule ?? "DANS MA VILLE..."}
        </div>
        <svg width="824" height="470" viewBox="0 0 880 490" style={{ background: theme.bgSecondary, borderRadius: 24 }}>
          {/* Sun/Moon + drifting clouds */}
          <circle cx="755" cy="86" r="38" fill="#FFD166" />
          <g transform={`translate(${(localFrame * 0.6) % 920 - 60}, 65)`}>
            <rect x="0" y="14" width="96" height="28" rx="14" fill="#FFFFFF" opacity="0.85" />
            <circle cx="32" cy="14" r="18" fill="#FFFFFF" opacity="0.85" />
            <circle cx="60" cy="12" r="22" fill="#FFFFFF" opacity="0.85" />
          </g>

          {/* Isometric street base */}
          <polygon points="40,390 840,390 840,470 40,470" fill="#3D405B" />
          {[100, 220, 340, 460, 580, 700].map((dx) => (
            <rect key={dx} x={dx} y="425" width="60" height="8" rx="4" fill="#F4F1DE" opacity="0.8" />
          ))}

          {/* Toy-block isometric buildings springing up */}
          {buildings.map((b, i) => {
            const sp = spring({ frame: Math.max(0, localFrame - b.delay), fps, config: { damping: 12, stiffness: 120 } });
            const curH = b.h * sp;
            const yTop = 390 - curH;
            return (
              <g key={i}>
                {/* Front-left face */}
                <rect x={b.x} y={yTop} width={b.w} height={curH} fill={b.left} rx="6" />
                {/* Side 3D extruded face */}
                <polygon
                  points={`${b.x + b.w},${yTop} ${b.x + b.w + 26},${yTop - 16} ${b.x + b.w + 26},${390 - 16} ${b.x + b.w},390`}
                  fill={b.right}
                />
                {/* Roof 3D face */}
                <polygon
                  points={`${b.x},${yTop} ${b.x + 26},${yTop - 16} ${b.x + b.w + 26},${yTop - 16} ${b.x + b.w},${yTop}`}
                  fill={b.top}
                />
                {/* Cute glowing windows */}
                {sp > 0.7 &&
                  [0, 1, 2].map((row) => (
                    <g key={row}>
                      <rect x={b.x + 16} y={yTop + 24 + row * 40} width="22" height="22" rx="4" fill="#FFF9E6" />
                      <rect x={b.x + 54} y={yTop + 24 + row * 40} width="22" height="22" rx="4" fill="#FFF9E6" />
                    </g>
                  ))}
              </g>
            );
          })}

          {/* Little animated blocky Roblox/toy character walking along street */}
          <g transform={`translate(${walkerX}, ${372 + walkerBob})`}>
            <rect x="0" y="0" width="26" height="26" rx="6" fill="#FFD166" stroke="#14213D" strokeWidth="3" />
            <circle cx="9" cy="11" r="2.5" fill="#14213D" />
            <circle cx="18" cy="11" r="2.5" fill="#14213D" />
            <rect x="2" y="26" width="22" height="26" rx="5" fill="#FF5A5F" stroke="#14213D" strokeWidth="3" />
            <rect x="4" y="52" width="7" height="14" rx="3" fill="#14213D" />
            <rect x="15" y="52" width="7" height="14" rx="3" fill="#14213D" />
          </g>
        </svg>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 8. TEMPLATE 4: "NATEASSETS" 3D GLASSMORPHISM + Z-CAMERA FLY-THROUGH + GLOW
  // -------------------------------------------------------------------------
  if (spec.type === "nate_glass_3d") {
    const camZ = interpolate(enter, [0, 1], [-420, 0]) + interpolate(localFrame, [0, durationFrames], [0, 75]);
    const rotY = Math.sin(localFrame * 0.035) * 9;
    const rotX = 6 + Math.cos(localFrame * 0.025) * 3;
    const lineProg = interpolate(localFrame, [10, Math.min(85, durationFrames)], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

    return (
      <div style={{ perspective: 1100, width: 900, height: 640, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            width: 840,
            padding: "46px 46px 38px",
            borderRadius: 34,
            background: theme.cardBg,
            border: `2px solid ${theme.cardBorder}`,
            backdropFilter: "blur(24px)",
            boxShadow: `0 0 65px ${theme.accentSoft}, 0 32px 80px ${theme.shadow}`,
            transform: `translateZ(${camZ}px) rotateY(${rotY}deg) rotateX(${rotX}deg)`,
            transformStyle: "preserve-3d",
            opacity: enter,
            fontFamily: "'Segoe UI', system-ui, sans-serif",
            position: "relative",
          }}
        >
          {/* Floating neon top pill in Z-space */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              background: theme.accentSoft,
              border: `1.5px solid ${theme.accent}`,
              color: theme.text,
              fontSize: 22,
              fontWeight: 800,
              padding: "8px 20px",
              borderRadius: 99,
              marginBottom: 22,
              transform: "translateZ(35px)",
              boxShadow: `0 0 24px ${theme.accentSoft}`,
            }}
          >
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: theme.accent, boxShadow: `0 0 12px ${theme.accent}` }} />
            {p.badge ?? "3D MOTION ANALYTICS"}
          </div>

          <div style={{ fontSize: 64, fontWeight: 900, color: theme.text, letterSpacing: "-0.03em", lineHeight: 1.06, transform: "translateZ(50px)" }}>
            {p.metric ?? "+420 %"}
          </div>
          <div style={{ fontSize: 28, fontWeight: 600, color: theme.textMuted, marginTop: 10, marginBottom: 30, transform: "translateZ(25px)" }}>
            {p.subtitle ?? "Croissance mesurée en temps réel"}
          </div>

          {/* Glowing animated curve (After Effects Trim Paths equivalent!) */}
          <svg width="744" height="210" viewBox="0 0 744 210" style={{ overflow: "visible" }}>
            <defs>
              <linearGradient id="nateGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={theme.accent} stopOpacity="0.38" />
                <stop offset="100%" stopColor={theme.accent} stopOpacity="0.0" />
              </linearGradient>
            </defs>
            {[45, 105, 165].map((gy) => (
              <line key={gy} x1="0" y1={gy} x2="744" y2={gy} stroke={theme.cardBorder} strokeWidth="1.5" strokeDasharray="6 6" />
            ))}
            <path
              d="M 10 185 C 150 175, 220 135, 340 125 C 460 115, 560 45, 730 22"
              fill="none"
              stroke={theme.accent}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray="900"
              strokeDashoffset={900 * (1 - lineProg)}
              style={{ filter: `drop-shadow(0 0 14px ${theme.accent})` }}
            />
            {lineProg > 0.92 && (
              <circle cx="730" cy="22" r="13" fill={theme.secondaryAccent} style={{ filter: `drop-shadow(0 0 16px ${theme.secondaryAccent})` }} />
            )}
          </svg>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 9. TEMPLATE 5: "3DDAMIEN" RETRO PS2 CUTSCENE FRAME (CRT + Low-Poly HUD)
  // -------------------------------------------------------------------------
  if (spec.type === "ps2_cutscene") {
    const camZoom = 1.0 + interpolate(localFrame, [0, durationFrames], [0, 0.09]);
    return (
      <div
        style={{
          width: 860,
          height: 620,
          borderRadius: 24,
          overflow: "hidden",
          border: `3px solid ${theme.accent}`,
          background: "#0A0E17",
          position: "relative",
          boxShadow: `0 0 40px ${theme.accentSoft}, 0 28px 65px ${theme.shadow}`,
          opacity: enter,
          fontFamily: "'Consolas', monospace",
        }}
      >
        {p.videoSrc ? (
          <OffthreadVideo
            src={staticFile(p.videoSrc)}
            muted
            style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${camZoom})` }}
          />
        ) : p.imageSrc ? (
          <Img
            src={staticFile(p.imageSrc)}
            style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${camZoom})`, filter: "contrast(1.18) saturate(0.9)" }}
          />
        ) : (
          /* Stylized retro PS2 midnight neon cityscape fallback */
          <svg width="860" height="620" viewBox="0 0 860 620" style={{ transform: `scale(${camZoom})` }}>
            <rect width="860" height="620" fill="#0B1020" />
            <polygon points="0,420 860,420 860,620 0,620" fill="#141B2D" />
            {/* Perspective retro grid floor */}
            {[-300, -150, 0, 150, 300, 450, 600].map((gx) => (
              <line key={gx} x1="430" y1="420" x2={gx + 220} y2="620" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="2" />
            ))}
            {[450, 495, 550].map((gy) => (
              <line key={gy} x1="0" y1={gy} x2="860" y2={gy} stroke="#38BDF8" strokeOpacity="0.3" strokeWidth="2" />
            ))}
            {/* Chunky low-poly skyline */}
            <rect x="65" y="185" width="120" height="235" fill="#1E293B" stroke="#38BDF8" strokeWidth="3" />
            <rect x="220" y="130" width="145" height="290" fill="#172033" stroke="#F43F5E" strokeWidth="3" />
            <rect x="520" y="160" width="130" height="260" fill="#1E293B" stroke="#38BDF8" strokeWidth="3" />
            <rect x="680" y="210" width="115" height="210" fill="#172033" stroke="#F43F5E" strokeWidth="3" />
            {/* Low-poly PS2 character silhouette */}
            <g transform={`translate(390, ${290 + Math.sin(localFrame * 0.14) * 5})`}>
              <polygon points="40,0 74,22 68,72 12,72 6,22" fill="#E2B89B" stroke="#090D16" strokeWidth="4" />
              <rect x="18" y="30" width="16" height="8" fill="#090D16" />
              <rect x="46" y="30" width="16" height="8" fill="#090D16" />
              <polygon points="8,76 72,76 86,180 -6,180" fill="#1E293B" stroke="#38BDF8" strokeWidth="4" />
            </g>
          </svg>
        )}
        {/* Authentic PS2 CRT scanlines + retro REC timestamp */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 2px, transparent 2px, transparent 5px)",
            pointerEvents: "none",
          }}
        />
        <div style={{ position: "absolute", top: 20, left: 24, color: "#38BDF8", fontSize: 22, fontWeight: 700, textShadow: "0 0 8px #38BDF8" }}>
          {p.hud ?? "PS2 // CAM-01 // 2004"}
        </div>
        {p.caption && (
          <div style={{ position: "absolute", bottom: 20, left: 24, right: 24, background: "rgba(9,13,22,0.84)", border: "2px solid #38BDF8", padding: "10px 18px", color: "#F8FAFC", fontSize: 26, fontWeight: 700 }}>
            {p.caption}
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 10. TEMPLATE 6: "TOGI / WANGP" FULL VIDEO CLIP CARD (For Local AI Videos!)
  // -------------------------------------------------------------------------
  if (spec.type === "video_clip") {
    const zoom = 1.0 + interpolate(localFrame, [0, durationFrames], [0, 0.08]);
    return (
      <div
        style={{
          width: 860,
          height: 680,
          borderRadius: 34,
          overflow: "hidden",
          border: `3px solid ${theme.cardBorder}`,
          boxShadow: `0 28px 65px ${theme.shadow}`,
          background: "#0B0B0D",
          position: "relative",
          transform: `scale(${0.92 + 0.08 * enter})`,
          opacity: enter,
        }}
      >
        {p.videoSrc ? (
          <OffthreadVideo
            src={staticFile(p.videoSrc)}
            muted
            style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${zoom})` }}
          />
        ) : (
          <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: theme.textMuted, padding: 40, textAlign: "center", fontFamily: "'Segoe UI', sans-serif" }}>
            <div style={{ fontSize: 64, marginBottom: 16 }}>🎬</div>
            <div style={{ fontSize: 30, fontWeight: 800, color: theme.text }}>{p.caption ?? "Clip vidéo WanGP / 3D"}</div>
            <div style={{ fontSize: 22, marginTop: 10 }}>Importe un clip .mp4 généré par WanGP ou Open Higgsfield</div>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 11. TEMPLATE 3: SLEEK 3D PHOTO CARD (Hybrid)
  // -------------------------------------------------------------------------
  return (
    <div
      style={{
        width: 840,
        background: theme.cardBg,
        border: `3px solid ${theme.cardBorder}`,
        borderRadius: 34,
        padding: 24,
        boxShadow: `0 26px 60px ${theme.shadow}`,
        transform: `translateY(${interpolate(enter, [0, 1], [80, 0])}px) rotate(${Math.sin(localFrame * 0.04) * 1.8}deg)`,
        opacity: enter,
      }}
    >
      {p.src && (
        <Img
          src={staticFile(p.src)}
          style={{ width: "100%", height: 520, objectFit: "cover", borderRadius: 22 }}
        />
      )}
      {p.caption && (
        <div
          style={{
            marginTop: 18,
            fontSize: 30,
            fontWeight: 800,
            color: theme.text,
            textAlign: "center",
            fontFamily: "'Segoe UI', system-ui, sans-serif",
          }}
        >
          {p.caption}
        </div>
      )}
    </div>
  );
};
