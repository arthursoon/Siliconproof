import React, { createContext, useContext } from "react";
import { AbsoluteFill, Easing, Img, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as jakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as inter } from "@remotion/google-fonts/Inter";
import { loadFont as mono } from "@remotion/google-fonts/JetBrainsMono";

export const DISPLAY = jakarta("normal", { weights: ["600", "700"], subsets: ["latin"] }).fontFamily;
export const SANS = inter("normal", { weights: ["400", "500", "600"], subsets: ["latin"] }).fontFamily;
export const MONO = mono("normal", { weights: ["400", "500"], subsets: ["latin"] }).fontFamily;
/** Same values as css/styles.css. */
export const C = { bg: "#05070E", card: "#0B0F1A", text: "#F1F5FB", dim: "#97A3B9", line: "rgba(255,255,255,.1)", blue: "#10B981", sky: "#4ADEAE", slate: "#A9B6CC", ok: "#10B981", okInk: "#4ADEAE", bad: "#F43F5E", badInk: "#FF7A90", warn: "#F59E0B" };

export type SceneT = { id: string; from: number; frames: number; cues: Record<string, number> };
const Cues = createContext<SceneT>({ id: "", from: 0, frames: 1, cues: {} });
export const useScene = () => useContext(Cues);
/** A 0 to 1 spring that starts on a spoken cue, or on a frame number. */
export const useAt = (cue: string | number, delay = 0, damping = 19) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), s = useContext(Cues);
  const start = typeof cue === "number" ? cue : s.cues[cue];
  if (start === undefined) throw new Error(`No cue ${cue} in scene ${s.id}`);
  return spring({ frame: f - start - delay + 3, fps, config: { damping, stiffness: 120, mass: 0.85 } });
};
/** Nothing on screen is smaller than 28 px at 1080p. */
export const MIN = 28;
export const legible = (n: number) => Math.max(MIN, n);
export const clamp = (p: number) => Math.min(1, Math.max(0, p));
export const mix = (p: number, a: number, b: number) => a + (b - a) * p;
export const count = (p: number, a: number, b: number) => Math.round(mix(Easing.out(Easing.cubic)(clamp(p)), a, b)).toLocaleString("en-US");

export const Scenes = ({ scenes, views }: { scenes: SceneT[]; views: Record<string, React.FC> }) => (
  <>{scenes.map((s, i) => {
    // Each scene starts while the last one is leaving, so the frame is never empty between them.
    const V = views[s.id], pre = i ? OVERLAP : 0, cues = Object.fromEntries(Object.entries(s.cues).map(([k, f]) => [k, f + pre]));
    return (
      <Sequence key={s.id} from={s.from - pre} durationInFrames={s.frames + pre} name={s.id}>
        <Cues.Provider value={{ ...s, frames: s.frames + pre, cues }}><Shot frames={s.frames + pre} first={i === 0} last={i === scenes.length - 1}><V /></Shot></Cues.Provider>
      </Sequence>); })}</>
);
const OVERLAP = 13;
/** Scenes change with a wipe: the new one is uncovered as the old one is covered, so headings never overlap. */
const Shot = ({ frames, first, last, children }: { frames: number; first: boolean; last: boolean; children: React.ReactNode }) => {
  const f = useCurrentFrame(), ease = { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) } as const;
  const enter = first ? 100 : interpolate(f, [0, OVERLAP], [0, 100], ease), leave = last ? 0 : interpolate(f, [frames - OVERLAP, frames], [0, 100], ease);
  return <><AbsoluteFill style={{ clipPath: `inset(0 ${100 - enter}% 0 ${leave}%)` }}>{children}</AbsoluteFill>
    {enter > 0 && enter < 100 && <div style={{ position: "absolute", left: `${enter}%`, top: 130, bottom: 70, width: 3, background: `linear-gradient(transparent, ${C.okInk}, transparent)` }} />}</>;
};

/** Obsidian canvas: 48px grid, a drifting emerald glow and a chapter bar. */
export const Backdrop = ({ scenes, total, tone = C.blue, right, wafer = 0 }: { scenes: SceneT[]; total: number; tone?: string; right?: string; wafer?: number }) => {
  const f = useCurrentFrame(), gx = 1380 + Math.sin(f / 170) * 160, gy = 420 + Math.cos(f / 210) * 90;
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <AbsoluteFill style={{ background: `radial-gradient(900px 640px at ${gx}px ${gy}px, ${tone}20, transparent 72%)` }} />
      <AbsoluteFill style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.032) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.032) 1px, transparent 1px)", backgroundSize: "48px 48px" }} />
      {wafer > 0 && <Chip x={760} y={60} w={1240} p={1} fade={wafer} />}
      <div style={{ position: "absolute", left: 96, right: 96, top: 52, display: "flex", alignItems: "center", gap: 16, fontFamily: DISPLAY, fontWeight: 700, fontSize: 28, letterSpacing: "-.03em", color: C.text }}>
        <Mark size={38} />SiliconProof<span style={{ marginLeft: "auto", fontFamily: MONO, fontWeight: 400, fontSize: MIN, letterSpacing: 0, color: C.dim }}>{right}</span></div>
      <div style={{ position: "absolute", left: 96, right: 96, bottom: 34, display: "flex", gap: 8 }}>
        {scenes.map((s) => <div key={s.id} style={{ flex: s.frames, height: 4, borderRadius: 2, background: "rgba(255,255,255,.1)", overflow: "hidden" }}><div style={{ height: 4, width: `${clamp((f - s.from) / s.frames) * 100}%`, background: C.blue }} /></div>)}</div>
    </AbsoluteFill>);
};

/** The site's 3D wafer, recorded from js/chip3d.js. Plays forward, then back, so it never jumps. */
export const Chip = ({ x, y, w, p = 1, offset = 0, fade = 1 }: { x: number; y: number; w: number; p?: number; offset?: number; fade?: number }) => {
  const n = 199, t = (useCurrentFrame() + offset) % (n * 2), i = t > n ? n * 2 - t : t;
  return <Img src={staticFile(`chip/${String(i).padStart(3, "0")}.webp`)} style={{ position: "absolute", left: x, top: y, width: w, opacity: clamp(p) * fade, transform: `scale(${mix(p, 0.86, 1)})` }} />;
};
export const Mark = ({ size = 40 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none"><rect x="6" y="6" width="28" height="28" rx="6" stroke={C.text} strokeWidth="2.4" />
    <path d="M13 20.500l5 5 9.500-11" stroke="#34D399" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M14 1v5M26 1v5M14 34v5M26 34v5M1 14h5M1 26h5M34 14h5M34 26h5" stroke={C.text} strokeWidth="2" opacity=".6" /></svg>
);
/** Headline whose words rise one after another. */
export const Head = ({ children, w = 1700, size = 84, y = 158 }: { children: string; w?: number; size?: number; y?: number }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  return <div style={{ position: "absolute", left: 96, top: y, width: w, fontFamily: DISPLAY, fontWeight: 700, fontSize: size, lineHeight: 1.06, letterSpacing: "-.04em", color: C.text, textWrap: "balance" }}>
    {children.split(" ").map((word, i) => { const p = spring({ frame: f + 12 - i * 1.500, fps, config: { damping: 18, stiffness: 190 } }); return <span key={i} style={{ display: "inline-block", marginRight: ".24em", opacity: clamp(p), transform: `translateY(${mix(p, 44, 0)}px)` }}>{word}</span>; })}</div>;
};
export const Card = ({ x, y, w, h, p = 1, tone, pad = 34, style, children }: { x: number; y: number; w: number; h?: number; p?: number; tone?: string; pad?: number; style?: React.CSSProperties; children?: React.ReactNode }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box", padding: pad, borderRadius: 22, background: tone ? `linear-gradient(${tone}1c, ${tone}0c), ${C.card}` : C.card, border: `1.500px solid ${tone ? `${tone}80` : C.line}`, boxShadow: `inset 0 1.500px 0 rgba(255,255,255,.13), 0 34px 70px -34px #000${tone ? `, 0 0 70px -22px ${tone}` : ""}`, opacity: clamp(p), transform: `translateY(${mix(p, 46, 0)}px) scale(${mix(p, 0.96, 1)})`, ...style }}>{children}</div>
);
export const At = ({ x, y, p = 1, w, children }: { x: number; y: number; p?: number; w?: number; children: React.ReactNode }) => <div style={{ position: "absolute", left: x, top: y, width: w, opacity: clamp(p), transform: `translateY(${mix(p, 24, 0)}px)` }}>{children}</div>;
export const Big = ({ size, color = C.text, children }: { size: number; color?: string; children: React.ReactNode }) => <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: size, lineHeight: 1.05, letterSpacing: "-.045em", wordSpacing: ".08em", color, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{children}</div>;
export const T = ({ size = 28, color = C.dim, mono: m, children }: { size?: number; color?: string; mono?: boolean; children: React.ReactNode }) => <div style={{ fontFamily: m ? MONO : SANS, fontSize: legible(size), lineHeight: 1.42, color }}>{children}</div>;
export const Badge = ({ kind, children, p = 1 }: { kind: "ok" | "bad" | "warn" | "blue"; children: React.ReactNode; p?: number }) => {
  const [c, ink] = { ok: [C.ok, C.okInk], bad: [C.bad, C.badInk], warn: [C.warn, "#FBBF5C"], blue: [C.blue, C.sky] }[kind];
  return <span style={{ display: "inline-flex", alignItems: "center", gap: 12, padding: "10px 18px", borderRadius: 10, border: `1.500px solid ${c}88`, background: `${c}22`, color: ink, fontFamily: MONO, fontWeight: 500, fontSize: MIN, whiteSpace: "nowrap", opacity: clamp(p), transform: `scale(${mix(p, 1.35, 1)})` }}>{children}</span>;
};
export const Tick = ({ p, cross, size = 40 }: { p: number; cross?: boolean; size?: number }) => { const c = cross ? C.bad : C.ok; return (
  <svg width={size} height={size} viewBox="0 0 38 38" style={{ flex: "none" }}><circle cx="19" cy="19" r="17" fill={c} fillOpacity={0.16 * clamp(p)} stroke={p > 0.05 ? c : "#46526A"} strokeWidth="2" />
    <path d={cross ? "M13 13l12 12M25 13L13 25" : "M11 19.500l5.500 5.500L27 14"} fill="none" stroke={cross ? C.badInk : C.okInk} strokeWidth="3.200" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp(p)} opacity={p > 0.03 ? 1 : 0} /></svg>); };
/** Dots until the value is known, then hex that settles from left to right. Never shows a hash that is not real. */
export const Hash = ({ value, p, size = 30, color = C.text, chunk = 64 }: { value: string; p: number; size?: number; color?: string; chunk?: number }) => {
  const f = useCurrentFrame(), s = value.replace(/^0x/, ""), done = p > 0.995 ? s.length : Math.floor(clamp(p) * s.length), rows: string[][] = [];
  const chars = [...s].map((c, i) => (i < done ? c : p > 0.01 && i < done + 10 ? "0123456789abcdef"[Math.floor(random(`${value}${i}${Math.floor(f / 2)}`) * 16)] : "·"));
  for (let i = 0; i < chars.length; i += chunk) rows.push(chars.slice(i, i + chunk));
  return <div style={{ fontFamily: MONO, fontSize: legible(size), lineHeight: 1.5 }}>{rows.map((r, k) => <div key={k}>{r.map((c, i) => <span key={i} style={{ color: k * chunk + i < done ? color : "#3E4A63" }}>{c}</span>)}</div>)}</div>;
};
export const Svg = ({ children }: { children: React.ReactNode }) => <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>{children}</svg>;
export const Wire = ({ d, p, color = "#10B981" }: { d: string; p: number; color?: string }) => { const f = useCurrentFrame(); return (
  <g opacity={clamp(p * 1.500)}><path d={d} fill="none" stroke={color} strokeOpacity=".28" strokeWidth="3" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp(p)} />
    {p > 0.9 && <path d={d} fill="none" stroke={color} strokeWidth="3.500" strokeLinecap="round" strokeDasharray="14 22" strokeDashoffset={-f * 1.600} />}</g>); };
const ICON: Record<string, React.ReactNode> = {
  distributor: <path d="M-17 -8L0 -17 17 -8V10L0 19-17 10ZM-17 -8L0 1 17 -8M0 1V19" />, lab: <path d="M-7 -18H7M-4 -18V-5L-15 14Q-16 18 -12 18H12Q16 18 15 14L4 -5V-18M-10 7H10" />,
  broker: <path d="M-18 -6H14L6 -14M18 6H-14L-6 14" />, buyer: <path d="M-17 17V-3L-6 4V-3L5 4V-17H16V17ZM-8 11H-3M4 11H9" />, attacker: <path d="M0 -18L18 15H-18ZM0 -6V4M0 9.500V10" />
};
export const Node = ({ x, y, p = 1, role, label, sub, tone = C.slate, on }: { x: number; y: number; p?: number; role: keyof typeof ICON; label: string; sub?: string; tone?: string; on?: boolean }) => (
  <g opacity={clamp(p)} transform={`translate(${x} ${y}) scale(${mix(p, 0.6, 1)})`}>
    {on && <rect x="-70" y="-70" width="140" height="140" rx="36" fill={tone} opacity=".12" />}
    <rect x="-54" y="-54" width="108" height="108" rx="26" fill="#0F1524" stroke={tone} strokeWidth="2.500" />
    <g fill="none" stroke={tone} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" transform="scale(1.250)">{ICON[role]}</g>
    <text y={104} textAnchor="middle" fill={C.text} fontFamily={SANS} fontSize="29" fontWeight="600">{label}</text>
    {sub && <text y={142} textAnchor="middle" fill={C.dim} fontFamily={MONO} fontSize="28">{sub}</text>}
  </g>
);
/** A tray of dies that fills diagonally. `out` leaves a gap. */
export const Dies = ({ x, y, cols, rows, s = 34, gap = 9, color, p = 1, out = -1 }: { x: number; y: number; cols: number; rows: number; s?: number; gap?: number; color: (i: number) => string; p?: number; out?: number }) => (
  <g>{Array.from({ length: cols * rows }, (_, i) => { const cx = i % cols, cy = Math.floor(i / cols), q = clamp(p * (cols + rows) * 1.150 - cx - cy), c = color(i), X = x + cx * (s + gap), Y = y + cy * (s + gap);
    return i === out ? <rect key={i} x={X} y={Y} width={s} height={s} rx="6" fill="none" stroke="#3E4A63" strokeWidth="2" strokeDasharray="4 5" /> : <g key={i} opacity={q}><rect x={X} y={Y} width={s} height={s} rx="6" fill={c} fillOpacity=".2" stroke={c} strokeWidth="2" /><rect x={X + s * 0.3} y={Y + s * 0.3} width={s * 0.4} height={s * 0.4} rx="2" fill={c} fillOpacity=".7" /></g>; })}</g>
);
