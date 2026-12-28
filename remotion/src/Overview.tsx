import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import timing from "./overview-timing.json";
import { At, Backdrop, Badge, Big, C, Card, Chip, DISPLAY, Dies, Hash, Head, MONO, Mark, Node, SANS, Scenes, Svg, T, Tick, Wire, clamp, count, mix, useAt } from "./kit";

const Crisis = () => {
  const chip = useAt(0), market = useAt("market"), fake = useAt("fake", 0, 12), stat = useAt("stat", 0, 40);
  return <><Chip x={860} y={130} w={1010} p={chip} /><Head w={820}>Shortages open the door to fakes</Head>
    <At x={96} y={470} p={market}><Badge kind="blue">Open market</Badge></At><At x={330} y={470} p={fake}><Badge kind="bad" p={fake}>Counterfeit risk</Badge></At>
    <At x={96} y={600} p={stat} w={860}><Big size={190}>{count(stat, 0, 1055)}</Big><div style={{ marginTop: 14 }}><T size={32} color={C.text}>suspect or nonconforming parts reported in 2024</T></div><div style={{ marginTop: 8 }}><T size={23}>Source: ERAI 2024 Annual Report</T></div></At></>;
};

const Retest = () => {
  const lab = useAt("lab"), cost = useAt("cost"), stops = useAt("stops"), again = useAt("again");
  const xs = [230, 716, 1203, 1690], who = [["distributor", "Distributor"], ["broker", "Broker"], ["broker", "Second broker"], ["buyer", "Buyer"]] as const;
  const tests = [cost, useAt("stops", 14), again];
  return <><Head>Every handover starts the testing again</Head>
    <Svg>{xs.slice(0, 3).map((x, i) => <Wire key={x} d={`M${x + 78} 480H${xs[i + 1] - 78}`} p={i ? stops : lab} color={C.warn} />)}{xs.map((x, i) => <Node key={x} x={x} y={480} p={useAt(8 + i * 5)} role={who[i][0]} label={who[i][1]} />)}</Svg>
    {tests.map((p, i) => <Card key={i} x={xs[i] + 78} y={690} w={330} p={p} tone={C.warn} pad={26}><T size={24}>AS6171 test {i + 1}</T><div style={{ marginTop: 8 }}><Big size={40}>US$800–2,000</Big></div></Card>)}
    <At x={96} y={905} p={cost}><T size={24}>Group estimate</T></At></>;
};

const Besu = () => {
  const rec = useAt("record"), besu = useAt("besu"), mem = useAt("members"), poa = useAt("poa"), f = useCurrentFrame();
  const n = [["lab", "Labs", 1390, 250], ["distributor", "Distributors", 1720, 480], ["buyer", "Buyers", 1390, 720], ["broker", "Brokers", 1060, 480]] as const;
  return <><Head w={840}>One record that members share</Head>
    <Svg>{n.map(([r, , x, y], i) => { const [, , a, b] = n[(i + 1) % 4]; return <Wire key={r} d={`M${mix(0.28, x, a)} ${mix(0.28, y, b)}L${mix(0.72, x, a)} ${mix(0.72, y, b)}`} p={mem} />; })}
      {n.map(([r, l, x, y], i) => <Node key={r} x={x} y={y} p={useAt("record", i * 4)} role={r} label={l} on={mem > 0.5} tone={mem > 0.5 ? C.okInk : "#60A5FA"} />)}
      <g transform={`translate(1390 480) scale(${mix(rec, 0.5, 1)})`} opacity={clamp(rec)}><rect x="-66" y="-40" width="132" height="80" rx="18" fill="#101B38" stroke="#60A5FA" strokeWidth="2.500" /><text y="9" textAnchor="middle" fill={C.text} fontFamily={MONO} fontSize="25">ledger</text></g></Svg>
    <Card x={96} y={440} w={780} p={besu} tone={C.blue}><Big size={48}>Hyperledger Besu</Big><div style={{ marginTop: 14 }}><T size={29}>Permissioned. Only approved members join.</T></div></Card>
    <At x={96} y={690} p={poa}><div style={{ display: "flex", gap: 16 }}>{[0, 1, 2, 3].map((i) => { const on = Math.floor(f / 14) % 4 === i; return <div key={i} style={{ width: 177, padding: "20px 0", textAlign: "center", borderRadius: 14, border: `1.500px solid ${on ? C.ok : C.line}`, background: on ? `${C.ok}22` : C.card, fontFamily: MONO, fontSize: 24, color: on ? C.okInk : C.dim }}>block {i + 1}</div>; })}</div>
      <div style={{ marginTop: 24 }}><T size={29} color={C.text}>Proof of authority: known validators sign.</T></div><div style={{ marginTop: 6 }}><T size={24}>Production design. The proof of concept runs on Sepolia.</T></div></At></>;
};

const good = "e21a328877936623f2955ae257430f1938bb5741d2cd7f2926024ceafe3d5b7b", bad = "31d8e6f04b9c275a90e37c1df5286ba4470b1ce893fd65a2e81c094d6ab7f35e";
const HashScene = () => {
  const rep = useAt("report"), enc = useAt("encrypt"), h = useAt("hash", 0, 60), ch = useAt("change", 0, 60), fail = useAt("fail", 0, 12);
  const rows = [["Visual", "a7f0 3c91 d2"], ["X-ray", "5be8 119a 04"], ["Decapsulation", "c04d 77e2 9f"], ["Electrical", "18fa e3b6 60"]];
  return <><Head>Private report, shared fingerprint</Head>
    <Card x={96} y={330} w={620} h={520} p={rep}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><T size={32} color={C.text}>AS6171 report</T><Badge kind="blue" p={enc}>Encrypted</Badge></div>
      <div style={{ marginTop: 26 }}>{rows.map(([a, b], i) => <div key={a} style={{ display: "flex", justifyContent: "space-between", padding: "21px 0", borderTop: `1.500px solid ${C.line}`, fontFamily: enc > 0.4 ? MONO : SANS, fontSize: 28, color: i === 3 && ch > 0.2 ? C.badInk : enc > 0.4 ? "#66748F" : C.text }}>{enc > 0.4 ? (i === 3 && ch > 0.2 ? "18fa e3b7 60" : b) : a}<span style={{ color: C.dim }}>{enc > 0.4 ? "off-chain" : "Pass"}</span></div>)}</div></Card>
    <Svg><Wire d="M734 590H858" p={h} color={ch > 0.3 ? C.bad : "#3B82F6"} /></Svg>
    <Card x={876} y={330} w={948} h={240} p={h} tone={C.ok}><T size={27}>SHA-256 on the ledger</T><div style={{ marginTop: 14 }}><Hash value={good} p={h} size={45} chunk={32} color={C.okInk} /></div></Card>
    <Card x={876} y={610} w={948} h={240} p={ch} tone={C.bad}><div style={{ display: "flex", justifyContent: "space-between" }}><T size={27}>After one character changes</T></div><div style={{ marginTop: 14 }}><Hash value={bad} p={ch} size={45} chunk={32} color={C.badInk} /></div></Card>
    <div style={{ position: "absolute", left: 1610, top: 632 }}><Badge kind="bad" p={fail}>No match</Badge></div>
    <At x={96} y={885} p={ch}><T size={23}>The second hash is an example.</T></At></>;
};

const Custody = () => {
  const seal = useAt("seal"), qty = useAt("qty"), split = useAt("split", 0, 16), unit = useAt("unit"), chip = useAt("chip", 0, 11);
  return <><Head w={840}>Every seal checked, every unit counted</Head>
    {([["Seal ID matches", seal], ["Quantity matches", qty], ["Units add up", unit]] as const).map(([t, p], i) => <Card key={t} x={96} y={470 + i * 132} w={720} p={mix(p, 0.0, 1)} pad={28} style={{ display: "flex", alignItems: "center", gap: 24 }}><Tick p={p} size={46} /><T size={33} color={C.text}>{t}</T></Card>)}
    <Card x={900} y={210} w={924} h={700} p={useAt(6)} />
    <Svg><Dies x={945} y={258} cols={12} rows={9} s={34} gap={9} p={useAt(10, 0, 60)} out={split > 0.03 ? 11 : -1} color={() => "#60A5FA"} />
      <g transform={`translate(${mix(split, 1435, 1660)} ${mix(split, 275, 440)}) scale(${mix(split, 1, 4.6) * mix(chip, 0.94, 1)})`}><rect x="-17" y="-17" width="34" height="34" rx="6" fill={C.ok} fillOpacity=".2" stroke={C.okInk} strokeWidth={mix(split, 2, 0.8)} /><rect x="-7" y="-7" width="14" height="14" rx="2" fill={C.ok} fillOpacity=".75" /></g></Svg>
    <At x={945} y={700} p={seal}><Big size={84}>{count(split, 1400, 1399)}</Big><T size={28}>units in LOT-A7</T></At>
    <At x={1580} y={700} p={split}><Big size={84} color={C.okInk}>1</Big><T size={28}>LOT-A7-1</T></At></>;
};

const Standards = () => {
  const semi = useAt("semi"), ai = useAt("ai"), check = useAt("check", 0, 60), f = useCurrentFrame();
  return <><Head>Built around industry standards</Head>
    {["T25", "T26"].map((t, i) => <Card key={t} x={96} y={330 + i * 262} w={700} h={230} p={useAt("semi", i * 7)}><Big size={72}>SEMI {t}</Big><div style={{ marginTop: 14 }}><T size={29}>Traceability standard for chip supply chains</T></div></Card>)}
    <Card x={850} y={330} w={974} h={492} p={ai} tone={C.blue}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><T size={32} color={C.text}>AI visual inspection</T><Badge kind="blue">Roadmap</Badge></div></Card>
    <Svg><g opacity={clamp(ai)}>{[0, 1, 2, 3].map((i) => { const x = 935 + i * 212, ok = check > 0.1 + i * 0.22; return <g key={i} transform={`translate(${x} 520)`}>{[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M-18 ${20 + k * 28}H0M150 ${20 + k * 28}H168`} stroke="#6D7B96" strokeWidth="7" />)}<rect width="150" height="152" rx="14" fill="#0F1524" stroke={ok ? C.ok : "#6D7B96"} strokeWidth="3" /><circle cx="24" cy="24" r="6" fill="#6D7B96" />{ok ? <path d="M52 78l18 18 32-38" fill="none" stroke={C.okInk} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /> : <text x="75" y="85" textAnchor="middle" fill={C.dim} fontFamily={MONO} fontSize="22">MCU</text>}</g>; })}
      <rect x={890 + ((Math.sin(f / 20) + 1) / 2) * 880} y="485" width="4" height="222" rx="2" fill="#7DB0FF" /><rect x={850 + ((Math.sin(f / 20) + 1) / 2) * 880} y="485" width="84" height="222" fill="#3B82F6" opacity=".14" /></g></Svg>
    <At x={96} y={870} p={semi} w={700}><T size={24}>Not yet assessed against either standard.</T></At><At x={850} y={870} p={ai} w={970}><T size={24}>Planned with vendors such as Cybord. No partnership is confirmed.</T></At></>;
};

const Pricing = () => {
  const cols = [["Distributors", "US$499", "per month", "Plus US$15 per lot listed", useAt("dist")], ["Buyers", "10 free", "checks per month", "Then US$30 per check", useAt("buyer")], ["Accredited labs", "20%", "of check fees earned", "Free to join", useAt("lab")]] as const;
  return <><Head>Pay per check, not per test</Head>{cols.map(([n, a, u, s, p], i) => <Card key={n} x={96 + i * 588} y={360} w={552} h={470} p={p} pad={44} tone={i === 1 ? C.blue : undefined}><T size={33} color={C.text}>{n}</T><div style={{ marginTop: 54 }}><Big size={112}>{a}</Big></div><div style={{ marginTop: 10 }}><T size={31}>{u}</T></div><div style={{ marginTop: 38, paddingTop: 28, borderTop: `1.500px solid ${C.line}` }}><T size={30} color={C.text}>{s}</T></div></Card>)}</>;
};

const Esg = () => {
  const e = useAt("energy", 0, 30), s = useAt("scrap"), g = useAt("finance");
  return <><Head>Fewer tests, less waste</Head>
    <Card x={96} y={330} w={850} h={300} p={useAt(12)}><T size={29}>Lab tests for one lot, three handovers</T>{([["Today", 3, C.warn], ["SiliconProof", 1, C.ok]] as const).map(([t, n, c], i) => <div key={t} style={{ display: "flex", alignItems: "center", gap: 20, marginTop: i ? 22 : 32 }}><div style={{ width: 200 }}><T size={28} color={C.text}>{t}</T></div><div style={{ width: 470 * (n / 3) * clamp(e), height: 48, borderRadius: 10, background: `linear-gradient(90deg, ${c}66, ${c})` }} /><div style={{ opacity: clamp(e) }}><Big size={42}>{n}</Big></div></div>)}</Card>
    <Card x={984} y={330} w={840} h={300} p={s}><T size={29}>Good chips kept in use</T></Card><Svg><Dies x={1020} y={430} cols={18} rows={4} s={32} gap={9} p={s} color={() => C.ok} /></Svg>
    <Card x={96} y={668} w={1728} h={200} p={g} tone={C.blue} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}><div><Big size={50}>A record for green finance</Big><div style={{ marginTop: 10 }}><T size={29}>Avoided tests can be counted from the ledger.</T></div></div><Badge kind="warn">Not yet measured</Badge></Card>
    <At x={96} y={900} p={useAt(20)}><T size={23}>Illustrative.</T></At></>;
};

const Close = () => {
  const m = useAt(3), a = useAt("once"), b = useAt("check");
  return <AbsoluteFill><Chip x={900} y={110} w={990} p={m} offset={120} />
    <At x={96} y={330} p={m}><div style={{ display: "flex", alignItems: "center", gap: 28, fontFamily: DISPLAY, fontWeight: 700, fontSize: 112, letterSpacing: "-.045em", color: C.text }}><Mark size={104} />SiliconProof</div></At>
    <At x={96} y={510} p={a}><Big size={62}>Test once.</Big></At><At x={96} y={590} p={b}><Big size={62} color={C.okInk}>Check at every handover.</Big></At>
    <At x={96} y={740} p={b}><T size={27}>Ngee Ann Polytechnic TMBI Project</T><T size={27}>Illustrative cost estimates</T></At></AbsoluteFill>;
};

export const Overview = () => (
  <AbsoluteFill><Backdrop scenes={timing.scenes as never} total={timing.frames} /><Audio src={staticFile("overview.wav")} />
    <Scenes scenes={timing.scenes as never} views={{ crisis: Crisis, retest: Retest, besu: Besu, hash: HashScene, custody: Custody, standards: Standards, pricing: Pricing, esg: Esg, close: Close }} /></AbsoluteFill>
);
