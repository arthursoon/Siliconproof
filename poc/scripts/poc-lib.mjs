import { ethers } from "ethers";
import { createCipheriv, createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const here = (p) => new URL(`../${p}`, import.meta.url);
export const loadArtifact = () => JSON.parse(readFileSync(here("artifacts/contracts/SiliconProofRegistry.sol/SiliconProofRegistry.json"), "utf8"));
const id = (s) => ethers.id(s);
const REPORT = here("evidence/lab-report-LOT-A7.enc"), REPORT_KEY = here(".report-key");
const LAB_REPORT = {
  notice: "Demonstration report created for a student proof of concept. Not issued by a real laboratory.",
  lot: "LOT-A7", part: "DEMO-MCU-32F4", quantity: 1400, method: "AS6171-style test plan",
  tests: ["External visual inspection", "X-ray", "XRF", "Decapsulation", "Electrical test"], result: "PASS",
};
export const STATUS = ["none", "verification_required", "verified", "rejected", "recheck_required"];
/** Long random seal codes, so a public hash cannot be guessed back into the code. */
const sealCode = () => "SEAL-" + randomBytes(10).toString("hex").toUpperCase().match(/.{5}/g).join("-");

/** SHA-256 of the AES-256-GCM encrypted report. Created once, then reused; the key stays in poc/.report-key (gitignored). */
export function reportHash({ persist }) {
  let bytes;
  if (existsSync(REPORT)) bytes = readFileSync(REPORT);
  else {
    const key = randomBytes(32), iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key, iv);
    bytes = Buffer.concat([iv, c.update(JSON.stringify(LAB_REPORT)), c.final(), c.getAuthTag()]);
    if (persist) { writeFileSync(REPORT_KEY, key.toString("hex"), { mode: 0o600 }); writeFileSync(REPORT, bytes); }
  }
  return "0x" + createHash("sha256").update(bytes).digest("hex");
}

/** Public RPCs are load-balanced, so a read can briefly hit a node that is one block behind. */
async function retry(fn, tries = 8) {
  for (let i = 1; ; i++) {
    try { return await fn(); } catch (e) { if (i === tries) throw e; await new Promise((r) => setTimeout(r, 2500)); }
  }
}

/** Gas money per role wallet: 15M gas at the current maximum fee. */
export async function roleStipend(provider) {
  const { maxFeePerGas, gasPrice } = await provider.getFeeData();
  return (maxFeePerGas ?? gasPrice * 2n) * 15_000_000n;
}

/** Deploys the registry and mines all ten scenarios. */
export async function runPoc({ provider, admin, persist, log = () => {} }) {
  const { abi, bytecode } = loadArtifact();
  const iface = new ethers.Interface(abi);
  const report = reportHash({ persist });
  const rejectReport = ethers.sha256(ethers.toUtf8Bytes("LOT-C2: demonstration rejection report"));
  // Four fresh wallets per run. Keys exist only in memory and are never written or logged.
  const roleNames = ["distributor", "lab", "broker", "buyer"];
  const [distributor, lab, broker, buyer] = roleNames.map(() => new ethers.Wallet(ethers.Wallet.createRandom().privateKey, provider));
  const roles = { distributor, lab, broker, buyer };

  const nonces = new Map();
  const send = async (signer, tx, gasLimit) => {
    const addr = await signer.getAddress();
    if (!nonces.has(addr)) nonces.set(addr, await provider.getTransactionCount(addr, "pending"));
    const nonce = nonces.get(addr);
    const sent = await signer.sendTransaction({ ...tx, nonce, gasLimit });
    nonces.set(addr, nonce + 1);
    let receipt = null;
    try { receipt = await sent.wait(1, 240_000); }
    catch (e) { if (e.code === "CALL_EXCEPTION" && e.receipt) receipt = e.receipt; else throw e; }
    const block = await retry(async () => (await provider.getBlock(receipt.blockNumber)) ?? Promise.reject(new Error("block not visible yet")));
    return { receipt, timestamp: new Date(Number(block.timestamp) * 1000).toISOString() };
  };
  // Valid calls use a live estimate plus 30%: Sepolia prices new state well above a local chain.
  const estimate = async (signer, tx) => (await retry(async () => provider.estimateGas({ ...tx, from: await signer.getAddress() }))) * 13n / 10n;
  const ok = async (signer, tx) => {
    const r = await send(signer, tx, await estimate(signer, tx));
    if (r.receipt.status !== 1) throw new Error(`unexpected revert ${r.receipt.hash}`);
    return r;
  };

  log("deploying");
  const dep = await ok(admin, { data: bytecode });
  const address = dep.receipt.contractAddress;
  log(`contract ${address}`);
  const call = (fn, args) => ({ to: address, data: iface.encodeFunctionData(fn, args) });

  const stipend = await roleStipend(provider);
  const setup = [];
  const doSetup = async (label, signer, tx) => {
    const r = await ok(signer, tx);
    setup.push({ label, txHash: r.receipt.hash, blockNumber: r.receipt.blockNumber, etherscanUrl: `https://sepolia.etherscan.io/tx/${r.receipt.hash}` });
    log(`setup: ${label}`);
  };
  for (const [n, w] of Object.entries(roles))
    await doSetup(`Fund ${n} wallet`, admin, { to: w.address, value: stipend });
  await doSetup("Authorize distributor", admin, call("setDistributor", [distributor.address, true]));
  await doSetup("Accredit lab", admin, call("setLab", [lab.address, true]));

  const L1 = "LOT-A7", CHIP = "LOT-A7-1", L2 = "LOT-C2";
  const PART = "DEMO-MCU-32F4";
  const S = { open: sealCode(), lab: sealCode(), parent: sealCode(), chip: sealCode(), bad: sealCode(), open2: sealCode() };
  const scenarios = [];

  const scenario = async (meta, signer, fn, args, inputs, outputs) => {
    const tx = call(fn, args);
    let revert = null;
    if (meta.type === "blocked") {
      // Capture the decoded custom error first; the mined receipt only carries status 0.
      revert = await retry(async () => {
        let d;
        try { await provider.call({ ...tx, from: signer.address }); }
        catch (e) { d = iface.parseError(e.data ?? e.info?.error?.data?.data ?? e.info?.error?.data); }
        if (d?.name !== meta.expectedError) throw new Error(`${meta.key}: expected ${meta.expectedError}, got ${d?.name}`);
        return { error: d.name, args: Object.fromEntries(d.fragment.inputs.map((p, i) => [p.name, d.args[i].toString()])) };
      });
    }
    // Attacks use a fixed limit. Estimating would fail, and the transaction would never be mined.
    const gasLimit = revert ? 500_000n : await estimate(signer, tx);
    const { receipt, timestamp } = await send(signer, tx, gasLimit);
    if (revert && receipt.gasUsed >= gasLimit) throw new Error(`${meta.key}: ran out of gas instead of hitting the rule`);
    const expected = meta.type === "blocked" ? 0 : 1;
    if (receipt.status !== expected) throw new Error(`${meta.key}: status ${receipt.status}, expected ${expected} (${receipt.hash})`);
    const extra = typeof outputs === "function" ? await retry(() => outputs(receipt)) : outputs;
    const { expectedError, ...info } = meta;
    scenarios.push({
      ...info, function: fn, from: signer.address, inputs,
      outputs: revert ? { ...extra, revertedWith: revert.error } : extra, revert,
      status: revert ? "reverted" : "success", txHash: receipt.hash, blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed.toString(), timestamp, etherscanUrl: `https://sepolia.etherscan.io/tx/${receipt.hash}`,
    });
    log(`${meta.id}. ${meta.key}: ${scenarios.at(-1).status}${revert ? ` (${revert.error})` : ""} ${receipt.hash}`);
  };
  const reg = new ethers.Contract(address, abi, provider);
  const lotState = async (label, r) => { const l = await reg.getLot(id(label), { blockTag: r.blockNumber }); return { status: STATUS[Number(l.status)], holder: l.holder, quantity: Number(l.quantity) }; };

  await scenario({ id: 1, key: "register", type: "valid", actor: "Independent distributor", title: "Register open-market lot",
    summary: "A distributor lists 1,400 units bought on the open market. The lot starts as verification_required and cannot be transferred." },
    distributor, "registerLot", [id(L1), id(PART), 1400, id(S.open)],
    { lotId: L1, part: PART, quantity: 1400, sealId: S.open }, (r) => lotState(L1, r));

  await scenario({ id: 2, key: "attest", type: "valid", actor: "Accredited lab", title: "Lab attests report hash",
    summary: "The lab anchors the SHA-256 of its encrypted report, applies its own seal, and moves the lot to verified." },
    lab, "attestLot", [id(L1), report, id(S.lab)],
    { lotId: L1, reportSha256: report, newSealId: S.lab }, (r) => lotState(L1, r));

  await scenario({ id: 3, key: "transfer", type: "valid", actor: "Independent distributor", title: "Sealed custody transfer",
    summary: "Custody passes to a broker only because the seal ID and the full quantity match the registry." },
    distributor, "transferCustody", [id(L1), broker.address, id(S.lab), 1400],
    { lotId: L1, to: broker.address, presentedSealId: S.lab, quantity: 1400 }, (r) => lotState(L1, r));

  await scenario({ id: 4, key: "split", type: "valid", actor: "Broker", title: "Split to a single chip",
    summary: "One chip leaves the 1,400-unit lot as its own child record. The parent drops to 1,399, so the total is conserved." },
    broker, "splitLot", [id(L1), id(CHIP), 1, id(S.lab), id(S.chip), id(S.parent)],
    { parentLotId: L1, childLotId: CHIP, childQuantity: 1, presentedSealId: S.lab, childSealId: S.chip, newParentSealId: S.parent },
    async (r) => { const p = await lotState(L1, r), c = await lotState(CHIP, r);
      return { parentRemaining: p.quantity, childQuantity: c.quantity, total: p.quantity + c.quantity, childStatus: c.status, parentStatus: p.status }; });

  await scenario({ id: 5, key: "unchecked", type: "blocked", expectedError: "LotNotVerified", actor: "Broker", title: "Sell before the re-check",
    summary: "The box was opened and resealed. The broker tries to sell the chip before any lab has checked it, and the status check blocks the sale." },
    broker, "transferCustody", [id(CHIP), buyer.address, id(S.chip), 1],
    { lotId: CHIP, to: buyer.address, presentedSealId: S.chip, quantity: 1 }, {});

  await scenario({ id: 6, key: "reseal", type: "valid", actor: "Accredited lab", title: "Lab checks the reseal",
    summary: "The lab confirms the new seal and count on the split-off chip. Only now can it be sold." },
    lab, "approveReseal", [id(CHIP), id(S.chip), 1],
    { lotId: CHIP, presentedSealId: S.chip, quantity: 1 }, (r) => lotState(CHIP, r));
  await doSetup("Lab checks the remaining 1,399", lab, call("approveReseal", [id(L1), id(S.parent), 1399]));

  await scenario({ id: 7, key: "verify", type: "valid", actor: "Buyer", title: "Buyer verifies the chip",
    summary: "A buyer checks one chip against its report hash and seal, and sees its lab attestation and full custody lineage." },
    buyer, "recordVerification", [id(CHIP), report, id(S.chip)],
    { lotId: CHIP, reportSha256: report, sealId: S.chip },
    async (r) => { const [l, c] = await reg.verifyLot(id(CHIP), report, id(S.chip), { blockTag: r.blockNumber });
      return { status: STATUS[Number(l.status)], lab: l.lab, reportMatches: l.reportSha256 === report, custodyEvents: c.length }; });

  await scenario({ id: 8, key: "unauthorized", type: "blocked", expectedError: "NotCurrentHolder", actor: "Independent distributor (no longer the holder)", title: "Unauthorized seller transfer",
    summary: "The distributor already sold this lot to the broker, then tries to sell it again with valid seal details. The holder check rejects it." },
    distributor, "transferCustody", [id(L1), buyer.address, id(S.parent), 1399],
    { lotId: L1, to: buyer.address, presentedSealId: S.parent, quantity: 1399 }, {});

  await doSetup("Register suspect lot LOT-C2", distributor, call("registerLot", [id(L2), id(PART), 160, id(S.open2)]));
  await doSetup("Lab rejects LOT-C2", lab, call("rejectLot", [id(L2), rejectReport]));

  await scenario({ id: 9, key: "rejected", type: "blocked", expectedError: "LotNotVerified", actor: "Independent distributor", title: "Resale of a scrapped lot",
    summary: "The lab rejected this lot for scrap. Its holder tries to sell it anyway, and the status check blocks the sale." },
    distributor, "transferCustody", [id(L2), buyer.address, id(S.open2), 160],
    { lotId: L2, to: buyer.address, presentedSealId: S.open2, quantity: 160 }, {});

  await scenario({ id: 10, key: "seal", type: "blocked", expectedError: "SealMismatch", actor: "Broker", title: "Broken seal and short quantity",
    summary: "The real holder ships with a broken seal and 200 units missing. The seal check fails first and stops the transfer." },
    broker, "transferCustody", [id(L1), buyer.address, id(S.bad), 1199],
    { lotId: L1, to: buyer.address, presentedSealId: S.bad, quantity: 1199, registeredQuantity: 1399 }, {});

  return {
    contractAddress: address, deployer: admin.address, deployTxHash: dep.receipt.hash,
    deployBlock: dep.receipt.blockNumber, deployedAt: dep.timestamp, reportSha256: report,
    roles: Object.fromEntries(Object.entries(roles).map(([n, w]) => [n, w.address])),
    setup, scenarios,
  };
}
