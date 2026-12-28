import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame } from "remotion";
import timing from "./overview-timing.json";
import { At, Backdrop, Badge, Big, C, Card, Chip, DISPLAY, Dies, Hash, Head, MONO, Mark, Node, SANS, Scenes, Svg, T, Tick, Wire, clamp, count, mix, useAt, useScene } from "./kit";

// Every scene shows its whole layout from the first frames. Spoken cues then light each part up,
// so no scene waits half empty. `lit` dims a part until its cue.
const lit = (p: number) => mix(clamp(p), 0.38, 1);
const useIn = (i = 0) => useAt(-16, i * 2);

/* ---- Hook: one chip in the lot has been relabelled ---- */
const FAKE = 4, spot = (i: number) => [1060 + (i % 3) * 300, 345 + Math.floor(i / 3) * 340] as const;
const Package = ({ x, y, old }: { x: number; y: number; old?: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    {[0, 90, 180, 270].map((a) => <g key={a} transform={`rotate(${a})`}>{[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((k) => <rect key={k} x={k * 20 - 5} y={-122} width="10" height="24" rx="2" fill="#C9A35A" />)}</g>)}
    <rect x="-104" y="-104" width="208" height="208" rx="14" fill="#141A28" stroke="#3A4560" strokeWidth="2" /><circle cx="-80" cy="-80" r="8" fill="#3A4560" />
    {old && <g><rect x="-92" y="-44" width="184" height="104" rx="6" fill="#222B3F" />{Array.from({ length: 14 }, (_, k) => <path key={k} d={`M${-90 + k * 13} -42L${-76 + k * 13} 58`} stroke="#56627D" strokeWidth="1.500" opacity=".7" />)}</g>}
    <g opacity={old ? 0.08 : 1} fill={C.text} fontFamily={MONO} textAnchor="middle"><text y="-2" fontSize="34" fontWeight="500">MCU-32</text><text y="38" fontSize="28" fill={C.dim}>2026</text></g>
    {old && <g transform="rotate(-7)" fill={C.badInk} fontFamily={MONO} textAnchor="middle"><text y="8" fontSize="36" fontWeight="500">MCU-08</text><text y="46" fontSize="28">2014</text></g>}
  </g>
);
const Hook = () => {
  const label = useAt("label"), close = useAt("close", 0, 24), fake = useAt("fake", -6, 13), tray = useIn();
  const [ax, ay] = spot(0), [bx, by] = spot(2), [cx, cy] = spot(FAKE);
  const lx = mix(close, mix(label, ax, bx), cx), ly = mix(close, mix(label, ay, by), cy), r = 178, Z = 1.55;
  const all = (lens: boolean) => [0, 1, 2, 3, 4, 5].map((i) => { const [x, y] = spot(i); return <Package key={i} x={x} y={y} old={lens && i === FAKE} />; });
  const edge = fake > 0.3 ? C.bad : C.okInk;
  return <><Head w={760} size={104}>The label looks right</Head>
    <Card x={96} y={424} w={700} p={useIn(0)} pad={26} style={{ display: "flex", alignItems: "center", gap: 24 }}><svg width="56" height="56" viewBox="-22 -22 44 44" fill="none" stroke={C.slate} strokeWidth="2.500" strokeLinejoin="round" strokeLinecap="round"><path d="M-17 17V-3L-6 4V-3L5 4V-17H16V17ZM-8 11H-3M4 11H9" /></svg><div><T size={36} color={C.text}>Buyer opens a new lot</T><T size={30}>From the open market</T></div></Card>
    <Card x={96} y={588} w={700} p={useIn(1)} tone={label > 0.5 ? C.ok : undefined} pad={26} style={{ display: "flex", alignItems: "center", gap: 24 }}><Tick p={label} size={52} /><div><T size={36} color={C.text}>Printed label</T><T size={30}>MCU-32, 2026</T></div></Card>
    <Card x={96} y={752} w={700} p={useIn(2)} tone={fake > 0.5 ? C.bad : undefined} pad={26} style={{ display: "flex", alignItems: "center", gap: 24 }}><Tick p={fake} cross size={52} /><div style={{ opacity: lit(close) }}><T size={36} color={C.text}>Under the magnifier</T><T size={30} color={fake > 0.5 ? C.badInk : C.dim}>{fake > 0.5 ? "Older part, relabelled" : "Checking the surface"}</T></div></Card>
    <Svg><defs><clipPath id="lens"><circle cx={lx} cy={ly} r={r} /></clipPath></defs><g opacity={clamp(tray)}>{all(false)}</g>
      <path d={`M${lx + r * 0.72} ${ly + r * 0.72}l96 96`} stroke="#5D6A86" strokeWidth="30" strokeLinecap="round" />
      <g clipPath="url(#lens)"><rect x={lx - r} y={ly - r} width={r * 2} height={r * 2} fill="#0A0F1B" /><g transform={`translate(${lx} ${ly}) scale(${Z}) translate(${-lx} ${-ly})`}>{all(true)}</g></g>
      <circle cx={lx} cy={ly} r={r} fill="none" stroke={edge} strokeWidth="10" /><circle cx={lx} cy={ly} r={r - 9} fill="none" stroke="#fff" strokeOpacity=".2" strokeWidth="3" /></Svg></>;
};

const Crisis = () => {
  const f = useCurrentFrame(), { cues } = useScene(), p = interpolate(f, [4, cues.stat + 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), stat = useAt("stat");
  return <><Chip x={850} y={120} w={1030} p={useIn()} /><Head w={820}>Shortages open the door to fakes</Head>
    <At x={96} y={455} p={useIn(1)}><div style={{ display: "flex", gap: 18 }}><span style={{ opacity: lit(useAt("short")) }}><Badge kind="warn">Shortage</Badge></span><span style={{ opacity: lit(useAt("market")) }}><Badge kind="bad">Open market</Badge></span></div></At>
    <At x={96} y={575} p={useIn(2)} w={860}><Big size={200} color={stat > 0.5 ? C.text : C.slate}>{count(p, 0, 1055)}</Big><div style={{ marginTop: 14 }}><T size={34} color={C.text}>suspect or nonconforming parts in 2024</T></div><div style={{ marginTop: 6 }}><T>Source: ERAI 2024 Annual Report</T></div></At></>;
};

const Retest = () => {
  const lab = useAt("lab"), cost = useAt("cost"), stops = useAt("stops"), again = useAt("again"), tests = [cost, useAt("stops", 14), again];
  const xs = [230, 716, 1203, 1690], who = [["distributor", "Distributor"], ["broker", "Broker"], ["broker", "Second broker"], ["buyer", "Buyer"]] as const;
  return <><Head>Every handover starts the testing again</Head>
    <Svg>{xs.slice(0, 3).map((x, i) => <g key={x}><path d={`M${x + 78} 440H${xs[i + 1] - 78}`} stroke="#2B3550" strokeWidth="3" /><Wire d={`M${x + 78} 440H${xs[i + 1] - 78}`} p={i ? stops : lab} color={C.warn} /></g>)}{xs.map((x, i) => <Node key={x} x={x} y={440} p={useIn(i)} role={who[i][0]} label={who[i][1]} />)}</Svg>
    {tests.map((p, i) => <Card key={i} x={xs[i] + 58} y={640} w={370} p={useIn(i + 1)} tone={p > 0.4 ? C.warn : undefined} pad={28}><div style={{ opacity: lit(p) }}><T size={30}>AS6171 test {i + 1}</T><div style={{ marginTop: 10 }}><Big size={45}>US$800–2,000</Big></div></div></Card>)}
    <At x={96} y={850} p={useIn(2)}><T size={30}>Our group&#8217;s cost estimate per test</T></At></>;
};

const Besu = () => {
  const rec = useAt("record"), besu = useAt("besu"), mem = useAt("members"), poa = useAt("poa"), f = useCurrentFrame();
  const n = [["lab", "Labs", 1390, 230], ["distributor", "Distributors", 1715, 470], ["buyer", "Buyers", 1390, 720], ["broker", "Brokers", 1065, 470]] as const;
  const t = (f % 60) / 60;
  return <><Head w={840}>One record that members share</Head>
    <Svg>{n.map(([r, , x, y], i) => { const [, , a, b] = n[(i + 1) % 4], d = `M${mix(0.28, x, a)} ${mix(0.28, y, b)}L${mix(0.72, x, a)} ${mix(0.72, y, b)}`; return <g key={r}><path d={d} stroke="#2B3550" strokeWidth="3" /><Wire d={d} p={rec} />{mem > 0.5 && <circle cx={mix(mix(t, 0.28, 0.72), x, a)} cy={mix(mix(t, 0.28, 0.72), y, b)} r="9" fill={C.okInk} />}</g>; })}
      {n.map(([r, l, x, y], i) => <Node key={r} x={x} y={y} p={useIn(i)} role={r} label={l} on={mem > 0.5} tone={mem > 0.5 ? C.okInk : C.slate} />)}
      <rect x="1312" y="426" width="156" height="88" rx="18" fill="#0D211C" stroke={C.ok} strokeWidth="2.500" /><text x="1390" y="480" textAnchor="middle" fill={C.text} fontFamily={MONO} fontSize="30">ledger</text></Svg>
    <Card x={96} y={420} w={780} p={useIn(1)} tone={besu > 0.4 ? C.blue : undefined}><div style={{ opacity: lit(besu) }}><Big size={56}>Hyperledger Besu</Big><div style={{ marginTop: 14 }}><T size={32}>Permissioned. Only approved members join.</T></div></div></Card>
    <At x={96} y={660} p={useIn(2)}><div style={{ display: "flex", gap: 16 }}>{[0, 1, 2, 3].map((i) => { const on = Math.floor(f / 14) % 4 === i; return <div key={i} style={{ width: 183, padding: "20px 0", textAlign: "center", borderRadius: 14, border: `1.500px solid ${on ? C.ok : C.line}`, background: on ? "#0C2A22" : C.card, fontFamily: MONO, fontSize: 28, color: on ? C.okInk : C.dim }}>block {i + 1}</div>; })}</div>
      <div style={{ marginTop: 24, opacity: lit(poa) }}><T size={34} color={C.text}>Proof of authority: known validators sign</T></div><div style={{ marginTop: 6 }}><T>Production design. Proof of concept: Sepolia.</T></div></At></>;
};

const good = "e21a328877936623f2955ae257430f1938bb5741d2cd7f2926024ceafe3d5b7b", bad = "31d8e6f04b9c275a90e37c1df5286ba4470b1ce893fd65a2e81c094d6ab7f35e";
const HashScene = () => {
  const enc = useAt("encrypt"), h = useAt("hash", 0, 60), ch = useAt("change", 0, 60), fail = useAt("fail", 0, 12);
  const rows = [["Visual", "a7f0 3c91 d2"], ["X-ray", "5be8 119a 04"], ["Decapsulation", "c04d 77e2 9f"], ["Electrical", "18fa e3b6 60"]];
  return <><Head>Private report, shared fingerprint</Head>
    <Card x={96} y={320} w={640} h={510} p={useIn()}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 56 }}><T size={34} color={C.text}>AS6171 report</T><Badge kind="ok" p={enc}>Encrypted</Badge></div>
      <div style={{ marginTop: 22 }}>{rows.map(([a, b], i) => <div key={a} style={{ display: "flex", justifyContent: "space-between", padding: "20px 0", borderTop: `1.500px solid ${C.line}`, fontFamily: enc > 0.4 ? MONO : SANS, fontSize: 30, color: i === 3 && ch > 0.2 ? C.badInk : enc > 0.4 ? "#8290AB" : C.text }}>{enc > 0.4 ? (i === 3 && ch > 0.2 ? "18fa e3b7 60" : b) : a}<span style={{ color: C.dim }}>{enc > 0.4 ? "off-chain" : "Pass"}</span></div>)}</div></Card>
    <Svg><path d="M752 575H860" stroke="#2B3550" strokeWidth="3" /><Wire d="M752 575H860" p={h} color={ch > 0.3 ? C.bad : C.ok} /></Svg>
    <Card x={876} y={320} w={948} h={238} p={useIn(1)} tone={h > 0.3 ? C.ok : undefined}><T size={30}>SHA-256 on the ledger</T><div style={{ marginTop: 12 }}><Hash value={good} p={h} size={45} chunk={32} color={C.okInk} /></div></Card>
    <Card x={876} y={592} w={948} h={238} p={useIn(2)} tone={ch > 0.3 ? C.bad : undefined}><T size={30}>After one character changes</T><div style={{ marginTop: 12 }}><Hash value={bad} p={ch} size={45} chunk={32} color={C.badInk} /></div></Card>
    <div style={{ position: "absolute", left: 1620, top: 614 }}><Badge kind="bad" p={fail}>No match</Badge></div>
    <At x={96} y={856} p={useIn(2)}><T>The second hash is an example.</T></At></>;
};

const Custody = () => {
  const seal = useAt("seal"), qty = useAt("qty"), split = useAt("split", 0, 16), unit = useAt("unit"), chip = useAt("chip", 0, 11);
  return <><Head w={840}>Every seal checked, every unit counted</Head>
    {([["Seal ID matches", seal], ["Quantity matches", qty], ["Units add up", unit]] as const).map(([t, p], i) => <Card key={t} x={96} y={450 + i * 136} w={740} p={useIn(i)} tone={p > 0.5 ? C.ok : undefined} pad={28} style={{ display: "flex", alignItems: "center", gap: 24 }}><Tick p={p} size={50} /><T size={36} color={C.text}>{t}</T></Card>)}
    <Card x={900} y={170} w={924} h={700} p={useIn(1)} />
    <Svg><Dies x={945} y={215} cols={12} rows={9} s={34} gap={9} p={useAt(-16, 0, 60)} out={split > 0.03 ? 11 : -1} color={() => C.slate} />
      <g transform={`translate(${mix(split, 1435, 1660)} ${mix(split, 232, 400)}) scale(${mix(split, 1, 5) * mix(chip, 0.94, 1)})`}><rect x="-17" y="-17" width="34" height="34" rx="6" fill={C.ok} fillOpacity=".2" stroke={C.okInk} strokeWidth={mix(clamp(split), 2, 0.8)} /><rect x="-7" y="-7" width="14" height="14" rx="2" fill={C.ok} fillOpacity=".75" /></g></Svg>
    <At x={945} y={660} p={useIn(2)}><Big size={92}>{count(split, 1400, 1399)}</Big><T size={32}>units in LOT-A7</T></At>
    <At x={1580} y={660} p={split}><Big size={92} color={C.okInk}>1</Big><T size={32}>LOT-A7-1</T></At></>;
};

const Standards = () => {
  const semi = useAt("semi"), ai = useAt("ai"), check = useAt("check", 0, 60), f = useCurrentFrame(), sweep = ((Math.sin(f / 20) + 1) / 2) * 800;
  return <><Head>Built around industry standards</Head>
    {["T25", "T26"].map((t, i) => <Card key={t} x={96} y={320 + i * 256} w={700} h={226} p={useIn(i)} tone={semi > 0.4 ? C.ok : undefined}><div style={{ opacity: lit(useAt("semi", i * 7)) }}><Big size={76}>SEMI {t}</Big><div style={{ marginTop: 12 }}><T size={31}>Supply chain traceability standard</T></div></div></Card>)}
    <Card x={850} y={320} w={974} h={482} p={useIn(1)} tone={ai > 0.4 ? C.blue : undefined}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", opacity: lit(ai) }}><T size={36} color={C.text}>AI visual inspection</T><Badge kind="warn">Roadmap</Badge></div></Card>
    <Svg><g opacity={lit(ai) * clamp(useIn(2))}>{[0, 1, 2, 3].map((i) => { const x = 935 + i * 212, ok = check > 0.1 + i * 0.22; return <g key={i} transform={`translate(${x} 510)`}>{[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M-18 ${20 + k * 28}H0M150 ${20 + k * 28}H168`} stroke="#6D7B96" strokeWidth="7" />)}<rect width="150" height="152" rx="14" fill="#0F1524" stroke={ok ? C.ok : "#6D7B96"} strokeWidth="3" /><circle cx="24" cy="24" r="6" fill="#6D7B96" />{ok ? <path d="M52 78l18 18 32-38" fill="none" stroke={C.okInk} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /> : <text x="75" y="88" textAnchor="middle" fill={C.dim} fontFamily={MONO} fontSize="28">MCU</text>}</g>; })}
      <rect x={890 + sweep} y="475" width="84" height="222" fill={C.ok} opacity=".12" /><rect x={974 + sweep} y="475" width="4" height="222" rx="2" fill={C.okInk} /></g></Svg>
    <At x={96} y={836} p={useIn(2)} w={740}><T>Not yet assessed against either standard</T></At><At x={850} y={836} p={useIn(2)} w={980}><T>Planned, for example with Cybord. Not a confirmed partner.</T></At></>;
};

const Pricing = () => {
  const cols = [["Sellers", "US$499", "a month, plus US$15 per lot", useAt("dist")], ["Buyers", "US$30", "a check, after 10 free", useAt("buyer")], ["Labs", "20%", "of each check on their reports", useAt("lab")]] as const;
  return <><Head>Pay per check, not per test</Head>
    <Card x={96} y={330} w={1728} h={330} p={useIn()} pad={0} style={{ display: "flex" }}>{cols.map(([n, a, u, p], i) => <div key={n} style={{ flex: 1, padding: "44px 44px", borderLeft: i ? `1.500px solid ${C.line}` : 0, opacity: lit(p) }}><T size={34} color={C.text}>{n}</T><div style={{ marginTop: 18 }}><Big size={112} color={p > 0.5 ? C.okInk : C.text}>{a}</Big></div><div style={{ marginTop: 12 }}><T size={30}>{u}</T></div></div>)}</Card>
    <At x={96} y={700} p={useIn(2)} w={1728}><div style={{ display: "flex", gap: 10, height: 110 }}><div style={{ width: 1378, boxSizing: "border-box", padding: "33px 36px", borderRadius: 18, background: "#0F3D31", border: `1.500px solid ${C.ok}` }}><T size={32} color={C.text}>SiliconProof US$24</T></div><div style={{ flex: 1, overflow: "hidden", boxSizing: "border-box", padding: "33px 30px", borderRadius: 18, background: "#1A2132", border: `1.500px solid ${C.line}`, whiteSpace: "nowrap" }}><T size={32} color={C.text}>Lab US$6</T></div></div></At></>;
};

const Esg = () => {
  const one = useAt("one", 0, 16), rows = [["Less lab energy", useAt("energy")], ["Less chip scrap", useAt("scrap")], ["A saving green lenders could audit", useAt("finance")]] as const, three = useAt("three");
  return <><Head>Three lab tests become one</Head>
    {[0, 1, 2].map((i) => { const gone = i ? clamp(one * 1.3 - (i - 1) * 0.2) : 0; return <Card key={i} x={96 + i * 290} y={330} w={266} h={300} p={useIn(i)} tone={i ? (gone > 0.5 ? undefined : C.warn) : C.ok} pad={26}><div style={{ opacity: mix(gone, 1, 0.45), textAlign: "center" }}><svg width="110" height="130" viewBox="-24 -26 48 52" fill="none" stroke={i ? (gone > 0.5 ? "#6D7B96" : "#FBBF5C") : C.okInk} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M-7 -18H7M-4 -18V-5L-15 14Q-16 18 -12 18H12Q16 18 15 14L4 -5V-18M-10 7H10" />{gone > 0.1 && <path d={`M-22 -22L${mix(gone, -22, 22)} ${mix(gone, -22, 22)}`} stroke={C.badInk} strokeWidth="3" />}</svg><div style={{ marginTop: 18, opacity: lit(three) }}><T size={30} color={C.text}>Handover {i + 1}</T></div><T>{i ? (gone > 0.5 ? "Checked" : "Lab test") : "Lab test"}</T></div></Card>; })}
    <Card x={96} y={668} w={846} h={190} p={useIn(2)} tone={one > 0.5 ? C.ok : undefined} style={{ display: "flex", alignItems: "center", gap: 34 }}><Big size={120} color={one > 0.5 ? C.okInk : C.text}>{one > 0.5 ? "1" : "3"}</Big><T size={36} color={C.text}>{one > 0.5 ? "lab test, then checks" : "lab tests for one lot"}</T></Card>
    {rows.map(([t, p], i) => <Card key={t} x={990} y={330 + i * 180} w={834} h={168} p={useIn(i + 1)} tone={p > 0.5 ? C.ok : undefined} style={{ display: "flex", alignItems: "center", gap: 26 }}><Tick p={p} size={58} /><T size={38} color={C.text}>{t}</T></Card>)}
    <At x={96} y={880} p={useIn(3)}><T>Expected benefits. Not yet measured.</T></At></>;
};

const Close = () => {
  const m = useIn(), a = useAt("once"), b = useAt("check");
  return <AbsoluteFill><Chip x={880} y={90} w={1030} p={m} offset={120} />
    <At x={96} y={270} p={m}><div style={{ display: "flex", alignItems: "center", gap: 24, fontFamily: DISPLAY, fontWeight: 700, fontSize: 76, letterSpacing: "-.045em", color: C.text }}><Mark size={76} />SiliconProof</div></At>
    <div style={{ position: "absolute", left: 96, top: 425, width: 860 }}><div style={{ opacity: lit(a) }}><Big size={112}>Test once.</Big></div><div style={{ opacity: lit(b), marginTop: 10 }}><Big size={112} color={b > 0.4 ? C.okInk : C.text}>Check at every</Big><Big size={112} color={b > 0.4 ? C.okInk : C.text}>handover.</Big></div></div>
    <At x={96} y={840} w={760} p={useIn(2)}><T size={30}>Ngee Ann Polytechnic student project. Costs are illustrative.</T></At></AbsoluteFill>;
};

const OverviewBackdrop = () => { const f = useCurrentFrame(), s = timing.scenes.find((x) => f >= x.from && f < x.from + x.frames); return <Backdrop scenes={timing.scenes as never} total={timing.frames} wafer={s && ["hook", "crisis", "close"].includes(s.id) ? 0 : 0.14} />; };
export const Overview = () => (
  <AbsoluteFill><OverviewBackdrop /><Audio src={staticFile("overview.wav")} />
    <Scenes scenes={timing.scenes as never} views={{ hook: Hook, crisis: Crisis, retest: Retest, besu: Besu, hash: HashScene, custody: Custody, standards: Standards, pricing: Pricing, esg: Esg, close: Close }} /></AbsoluteFill>
);
/** Film poster: the wafer alone. */
export const Poster = () => <AbsoluteFill><Backdrop scenes={[]} total={1} /><Chip x={330} y={-60} w={1260} offset={100} /></AbsoluteFill>;
