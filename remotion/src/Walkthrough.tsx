import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import results from "../../src/data/poc-results.json";
import timing from "./walkthrough-timing.json";
import { At, Backdrop, Badge, Big, C, Card, Dies, Hash, Head, MONO, Mark, Node, Scenes, Svg, T, Tick, Wire, clamp, count, mix, useAt, useScene } from "./kit";

// Every hash, block and address below comes from the recorded Sepolia results.
const scenario = (k: string) => { const s = results.scenarios.find((x) => x.key === k); if (!s) throw new Error(`No recorded transaction: ${k}`); return s; };
const short = (h: string) => `${h.slice(0, 10)}…${h.slice(-6)}`;
const WALLET: Record<string, string> = { register: "Distributor", attest: "AS6171 lab", transfer: "Distributor", split: "Broker", verify: "Buyer", unauthorized: "Distributor", rejected: "Distributor", seal: "Broker" };

const Step = ({ title, cue }: { title: string; cue: string }) => {
  const k = useScene().id, s = scenario(k), bad = s.status === "reverted", p = useAt(cue, 4, 13), slide = useAt(14), hash = useAt(cue, -4, 60), i = results.scenarios.indexOf(s);
  return <><Head w={760} size={76}>{title}</Head>
    <At x={96} y={440} p={useAt(12)}><T size={26}>{bad ? "Attack" : "Step"} {bad ? i - 4 : i + 1} of {bad ? 3 : 5}</T><div style={{ marginTop: 24 }}><T size={25}>Sent by</T><T size={34} color={C.text}>{WALLET[k]} wallet</T></div><div style={{ marginTop: 20 }}><T size={25}>Contract call</T><T size={31} mono color={C.sky}>{s.function}()</T></div></At>
    <Card x={96} y={776} w={1728} p={slide} tone={p > 0.4 ? (bad ? C.bad : C.ok) : undefined} pad={28}><div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 52 }}><T size={26}>Sepolia block <span style={{ fontFamily: MONO, color: C.text }}>{s.blockNumber.toLocaleString("en-US")}</span></T><div style={{ display: "flex", gap: 16, alignItems: "center" }}>{bad && <span style={{ opacity: clamp(p) }}><T size={25} mono color={C.badInk}>{s.revert!.error}()</T></span>}<Badge kind={bad ? "bad" : "ok"} p={p}>{bad ? "BLOCKED" : "CONFIRMED"}</Badge></div></div>
      <div style={{ marginTop: 6, display: "flex" }}><span style={{ fontFamily: MONO, fontSize: 41, lineHeight: 1.5, color: C.dim }}>0x</span><Hash value={s.txHash} p={hash} size={41} /></div></Card></>;
};
const Check = ({ y, cue, bad, children }: { y: number; cue: string; bad?: boolean; children: React.ReactNode }) => { const p = useAt(cue), show = useAt(10); return <Card x={930} y={y} w={894} p={show} pad={26} tone={p > 0.5 ? (bad ? C.bad : C.ok) : undefined} style={{ display: "flex", alignItems: "center", gap: 22 }}><Tick p={p} cross={bad} size={44} /><T size={32} color={C.text}>{children}</T></Card>; };

const Intro = () => {
  const c = useAt("contract", 0, 60), b = useAt("besu"), w = useAt("wallets"), e = useAt("eight"), f = useCurrentFrame();
  const who = [["distributor", "Distributor", results.roles.distributor], ["lab", "AS6171 lab", results.roles.lab], ["broker", "Broker", results.roles.broker], ["buyer", "Buyer", results.roles.buyer]] as const;
  return <><Head>The registry, live on Sepolia</Head>
    <Card x={96} y={300} w={1728} p={c} tone={C.blue}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><T size={28}>SiliconProofRegistry</T><Badge kind="blue" p={b}>Standing in for Besu</Badge></div><div style={{ display: "flex" }}><span style={{ fontFamily: MONO, fontSize: 56, lineHeight: 1.5, color: C.dim }}>0x</span><Hash value={results.contractAddress} p={c} size={56} /></div></Card>
    <Svg>{who.map(([r, l, a], i) => <Node key={r} x={310 + i * 433} y={620} p={useAt("wallets", i * 5)} role={r} label={l} sub={short(a)} />)}</Svg>
    <At x={96} y={840} p={e}><div style={{ display: "flex", gap: 14 }}>{results.scenarios.map((s, i) => { const bad = s.status === "reverted", c2 = bad ? C.bad : C.ok, lit = Math.floor(f / 6) % 8 === i; return <div key={s.id} style={{ width: 203.500, boxSizing: "border-box", padding: "18px 0", textAlign: "center", borderRadius: 14, background: `${c2}${lit ? "3a" : "18"}`, border: `1.500px solid ${c2}88`, fontFamily: MONO, fontSize: 28, color: bad ? C.badInk : C.okInk }}>{s.txHash.slice(0, 10)}</div>; })}</div></At></>;
};
const Register = () => {
  const q = useAt("qty", 0, 60), s = useAt("status");
  return <><Step title="Register an open-market lot" cue="status" /><Card x={930} y={170} w={894} h={560} p={useAt(8)} /><Svg><Dies x={970} y={212} cols={19} rows={6} s={34} gap={9} p={q} color={() => (s > 0.5 ? C.warn : C.slate)} /></Svg><At x={970} y={520} p={q}><Big size={104}>{count(q, 0, 1400)}</Big><T size={29}>chips in LOT-A7</T></At><At x={1430} y={600} p={s}><Badge kind="warn" p={s}>Not yet verified</Badge></At></>;
};
const Attest = () => {
  const r = useAt("report"), h = useAt("hash", 0, 60), s = useAt("status", 0, 13);
  return <><Step title="The lab anchors its report" cue="status" /><Card x={930} y={170} w={894} p={r} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><div><T size={33} color={C.text}>Encrypted lab report</T><T size={27}>Stays off the chain</T></div><svg width="58" height="66" viewBox="0 0 58 66" fill="none" stroke={C.sky} strokeWidth="4"><rect x="4" y="28" width="50" height="34" rx="8" /><path d="M15 28V18a14 14 0 0 1 28 0v10" /></svg></Card>
    <Svg><Wire d="M1377 330V396" p={h} /></Svg><Card x={930} y={408} w={894} p={h} tone={C.ok}><T size={27}>SHA-256 on the contract</T><div style={{ marginTop: 10 }}><Hash value={results.reportSha256} p={h} size={43} chunk={32} color={C.okInk} /></div></Card><At x={930} y={692} p={s}><Badge kind="ok" p={s}>LOT-A7 verified</Badge></At></>;
};
const Transfer = () => {
  const m = useAt("move", 0, 24), a = useAt(10), x = mix(m, 1130, 1624);
  return <><Step title="Custody moves under seal" cue="move" /><Svg><Wire d="M1130 270H1624" p={a} /><Node x={1090} y={270} p={a} role="distributor" label="Distributor" on={m < 0.5} /><Node x={1664} y={270} p={a} role="broker" label="Broker" on={m >= 0.5} tone={m >= 0.5 ? C.okInk : C.slate} /><g opacity={m > 0.02 && m < 0.96 ? 1 : 0}><rect x={x - 26} y={244} width="52" height="52" rx="10" fill="#0B2A22" stroke={C.okInk} strokeWidth="3" /></g></Svg><Check y={470} cue="seal">Seal matches: SEAL-417008</Check><Check y={600} cue="qty">Quantity matches: 1,400</Check></>;
};
const Split = () => {
  const c = useAt("child", 0, 15), pa = useAt("parent", 0, 40), t = useAt("total");
  return <><Step title="Split down to one chip" cue="total" /><Card x={930} y={170} w={894} h={560} p={useAt(6)} />
    <Svg><Dies x={970} y={212} cols={11} rows={6} s={34} gap={9} p={useAt(8, 0, 60)} out={c > 0.03 ? 10 : -1} color={() => C.slate} /><g transform={`translate(${mix(c, 1417, 1660)} ${mix(c, 229, 330)}) scale(${mix(c, 1, 4.4)})`}><rect x="-17" y="-17" width="34" height="34" rx="6" fill={C.ok} fillOpacity=".2" stroke={C.okInk} strokeWidth={mix(clamp(c), 2, 0.8)} /><rect x="-7" y="-7" width="14" height="14" rx="2" fill={C.ok} fillOpacity=".75" /></g></Svg>
    <At x={970} y={490} p={useAt(10)}><Big size={82}>{count(pa, 1400, 1399)}</Big><T size={27}>LOT-A7, SEAL-{pa > 0.5 ? "417009" : "417008"}</T></At><At x={1480} y={490} p={c}><Big size={82} color={C.okInk}>1</Big><T size={27}>LOT-A7-1, SEAL-417010</T></At><At x={970} y={646} p={t}><Badge kind="ok" p={t}>1,399 + 1 = 1,400</Badge></At></>;
};
const Verify = () => {
  const l = useAt("lineage", 0, 40), n = ["Registered", "Attested", "Transferred", "Split"];
  return <><Step title="A buyer checks one chip" cue="lineage" /><Check y={170} cue="lab">Attested by the lab wallet</Check><Check y={294} cue="hash">Report hash matches</Check><Check y={418} cue="seal">Seal matches: SEAL-417010</Check>
    <Svg><Wire d="M1010 610H1740" p={l} color={C.ok} />{n.map((t, i) => { const q = clamp(l * 1.800 - (3 - i) * 0.22); return <g key={t} opacity={mix(q, 0.25, 1)}><circle cx={1010 + i * 243} cy={610} r={17} fill="#0B2A22" stroke={C.okInk} strokeWidth="3" /><text x={1010 + i * 243} y={662} textAnchor="middle" fill={C.text} fontFamily="Inter" fontSize="28">{t}</text></g>; })}</Svg></>;
};
const Barrier = ({ p, x }: { p: number; x: number }) => <g opacity={clamp(p)}><path d={`M${x} ${270 - 100 * p}V${270 + 100 * p}`} stroke={C.bad} strokeWidth="8" strokeLinecap="round" /><path d={`M${x} 170V370`} stroke={C.bad} strokeWidth="44" opacity=".14" /></g>;
const Unauthorized = () => {
  const a = useAt("attack"), v = useAt("revert", 0, 12), s = useAt(12);
  return <><Step title="Selling the same lot twice" cue="revert" /><Svg><Wire d="M1160 270H1360" p={a} color={C.bad} /><Barrier p={v} x={1377} /><Node x={1090} y={270} p={s} role="attacker" label="Distributor" tone={C.badInk} on /><Node x={1664} y={270} p={s} role="buyer" label="Buyer" /></Svg><Check y={470} cue="attack">Seal copied: SEAL-417009</Check><Check y={600} cue="revert" bad>Caller no longer holds LOT-A7</Check></>;
};
const Rejected = () => {
  const a = useAt("attack");
  return <><Step title="Reselling a rejected lot" cue="revert" /><Card x={930} y={170} w={894} h={400} p={useAt(4)} tone={C.bad} /><Svg><Dies x={970} y={212} cols={19} rows={5} s={34} gap={9} p={useAt(6, 0, 60)} color={() => C.bad} /></Svg><At x={970} y={462} p={a}><Big size={56}>LOT-C2</Big></At><At x={1210} y={470} p={a}><Badge kind="bad" p={a}>Rejected by the lab</Badge></At><Check y={604} cue="revert" bad>Only verified lots can move</Check></>;
};
const Seal = () => {
  const a = useAt("attack", 0, 11), q = useAt("qty");
  return <><Step title="Broken seal, missing chips" cue="revert" /><Svg><g transform="translate(1377 270)" opacity={clamp(useAt(4))}>{[-1, 1].map((d) => <g key={d} transform={`translate(${d * a * 30} ${a * 6}) rotate(${d * a * 6})`}><path d={d < 0 ? "M0 -88H-330a16 16 0 0 0 -16 16V72a16 16 0 0 0 16 16H0L-22 44L16 4L-20 -40Z" : "M0 -88H330a16 16 0 0 1 16 16V72a16 16 0 0 1 -16 16H0L-22 44L16 4L-20 -40Z"} fill="#F3F0E8" stroke={C.bad} strokeWidth="3" /><path d={d < 0 ? "M-16 -50H-346V-72a16 16 0 0 1 16 -16H0Z" : "M-14 -50H346V-72a16 16 0 0 0 -16 -16H0Z"} fill="#C2202F" /></g>)}
    <text x={-190 - a * 30} y="28" textAnchor="middle" fill="#14181F" fontFamily={MONO} fontSize="38" fontWeight="500">SEAL</text><text x={190 + a * 30} y="28" textAnchor="middle" fill="#14181F" fontFamily={MONO} fontSize="38" fontWeight="500">000000</text></g></Svg>
    <Check y={470} cue="attack" bad>Seal does not match</Check><Card x={930} y={600} w={894} p={mix(q, 0, 1)} pad={26}><T size={32} color={C.text}>1,399 on record, 1,199 presented</T></Card></>;
};
const Close = () => {
  const b = useAt("three"), e = useAt("eight"), c = useAt("check");
  return <><div style={{ position: "absolute", left: 96, top: 140, display: "flex", gap: 110 }}>{([["5", "confirmed", useAt(5), C.okInk], ["3", "blocked", b, C.badInk]] as const).map(([n, l, p, col]) => <div key={l} style={{ opacity: clamp(p), transform: `translateY(${mix(p, 40, 0)}px)`, display: "flex", alignItems: "baseline", gap: 20 }}><Big size={150} color={col}>{n}</Big><T size={40} color={C.text}>{l}</T></div>)}</div>
    <Card x={96} y={330} w={1728} p={e} pad={26}>{results.scenarios.map((s, i) => { const bad = s.status === "reverted"; return <div key={s.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 10px", borderTop: i ? `1.500px solid ${C.line}` : 0 }}><T size={26} color={C.text}>{s.title}</T><span style={{ fontFamily: MONO, fontSize: 28, color: bad ? C.badInk : C.okInk }}>{s.txHash}</span></div>; })}</Card>
    <At x={96} y={862} p={c}><div style={{ display: "flex", gap: 20, alignItems: "center" }}><Mark size={52} /><T size={32} mono color={C.sky}>sepolia.etherscan.io/address/{results.contractAddress}</T></div></At></>;
};

const WalkBackdrop = () => { const f = useCurrentFrame(), s = timing.scenes.find((x) => f >= x.from && f < x.from + x.frames); return <Backdrop scenes={timing.scenes as never} total={timing.frames} tone={s && ["unauthorized", "rejected", "seal"].includes(s.id) ? C.bad : C.blue} right={`Ethereum Sepolia ${short(results.contractAddress)}`} wafer={0.13} />; };
export const Walkthrough = () => (
  <AbsoluteFill><WalkBackdrop /><Audio src={staticFile("walkthrough.wav")} />
    <Scenes scenes={timing.scenes as never} views={{ intro: Intro, register: Register, attest: Attest, transfer: Transfer, split: Split, verify: Verify, unauthorized: Unauthorized, rejected: Rejected, seal: Seal, close: Close }} /></AbsoluteFill>
);
