import { before, test } from "node:test";
import assert from "node:assert/strict";
import { ethers } from "ethers";
import { network } from "hardhat";
import { loadArtifact, runPoc } from "../scripts/poc-lib.mjs";

const id = ethers.id, H = id("report");
let provider, signers;
before(async () => {
  const conn = await network.create();
  provider = new ethers.BrowserProvider(conn.provider, undefined, { cacheTimeout: -1 });
  provider.pollingInterval = 20;
  signers = await Promise.all([0, 1, 2, 3, 4].map((i) => provider.getSigner(i)));
});
async function setup() {
  const { abi, bytecode } = loadArtifact();
  const [admin, dist, lab, a, b] = signers;
  const c = await new ethers.ContractFactory(abi, bytecode, admin).deploy();
  await c.waitForDeployment();
  await (await c.setDistributor(dist.address, true)).wait();
  await (await c.setLab(lab.address, true)).wait();
  const tx = async (s, fn, ...args) => (await c.connect(s)[fn](...args)).wait();
  const reverts = async (s, name, fn, ...args) => {
    try { await c.connect(s)[fn].staticCall(...args); }
    catch (e) {
      const d = e.revert ?? c.interface.parseError(e.data ?? e.info?.error?.data?.data ?? e.info?.error?.data);
      return assert.equal(d.name, name);
    }
    assert.fail(`${fn} should revert with ${name}`);
  };
  return { c, admin, dist, lab, a, b, tx, reverts };
}
async function verified() {
  const x = await setup();
  await x.tx(x.dist, "registerLot", id("L"), id("P"), 100, id("s0"));
  await x.tx(x.lab, "attestLot", id("L"), H, id("s1"));
  return x;
}

test("roles and lifecycle gates", async () => {
  const { dist, lab, a, tx, reverts } = await setup();
  await reverts(a, "NotAdmin", "setLab", a.address, true);
  await reverts(a, "NotAuthorizedDistributor", "registerLot", id("L"), id("P"), 1, id("s"));
  await reverts(dist, "InvalidQuantity", "registerLot", id("L"), id("P"), 0, id("s"));
  await tx(dist, "registerLot", id("L"), id("P"), 100, id("s0"));
  await reverts(dist, "LotAlreadyExists", "registerLot", id("L"), id("P"), 100, id("s0"));
  await reverts(dist, "LotNotVerified", "transferCustody", id("L"), a.address, id("s0"), 100);
  await reverts(dist, "NotAccreditedLab", "attestLot", id("L"), H, id("s1"));
  await tx(lab, "attestLot", id("L"), H, id("s1"));
  await reverts(lab, "LotNotPending", "rejectLot", id("L"), H);
});

test("transfer checks holder, seal and quantity", async () => {
  const { c, dist, a, b, tx, reverts } = await verified();
  await reverts(b, "NotCurrentHolder", "transferCustody", id("L"), a.address, id("s1"), 100);
  await reverts(dist, "SealMismatch", "transferCustody", id("L"), a.address, id("s0"), 100);
  await reverts(dist, "QuantityMismatch", "transferCustody", id("L"), a.address, id("s1"), 99);
  await tx(dist, "transferCustody", id("L"), a.address, id("s1"), 100);
  assert.equal((await c.getLot(id("L"))).holder, a.address);
  await reverts(dist, "NotCurrentHolder", "transferCustody", id("L"), b.address, id("s1"), 100);
});

test("splits conserve quantity across generations", async () => {
  const x = await verified();
  const { c, dist, a, tx, reverts } = x;
  await reverts(dist, "InvalidQuantity", "splitLot", id("L"), id("C"), 100, id("s1"), id("c"), id("s2"));
  await reverts(dist, "InvalidQuantity", "splitLot", id("L"), id("C"), 0, id("s1"), id("c"), id("s2"));
  await tx(dist, "splitLot", id("L"), id("C"), 10, id("s1"), id("c"), id("s2"));
  await reverts(dist, "LotNotVerified", "splitLot", id("L"), id("D"), 1, id("s2"), id("x"), id("s3"));
  await reverts(dist, "LotNotVerified", "splitLot", id("C"), id("G"), 1, id("c"), id("g"), id("c2"));
  await tx(x.lab, "approveReseal", id("C"), id("c"), 10);
  await tx(dist, "splitLot", id("C"), id("G"), 1, id("c"), id("g"), id("c2"));
  await tx(x.lab, "approveReseal", id("L"), id("s2"), 90);
  await tx(x.lab, "approveReseal", id("G"), id("g"), 1);
  const q = await Promise.all(["L", "C", "G"].map(async (l) => Number((await c.getLot(id(l))).quantity)));
  assert.deepEqual(q, [90, 9, 1]);
  // A later parent transfer must not appear in the grandchild's lineage.
  await tx(dist, "transferCustody", id("L"), a.address, id("s2"), 90);
  const lineage = await c.getLineage(id("G"));
  assert.deepEqual(lineage.map((e) => Number(e.action)), [0, 1, 4, 5, 6, 4, 5, 6]);
  await tx(a, "recordVerification", id("G"), H, id("g"));
  await reverts(a, "ReportHashMismatch", "verifyLot", id("G"), id("other"), id("g"));
  await reverts(a, "SealMismatch", "verifyLot", id("G"), H, id("other"));
});

test("full ten-scenario run mines four reverted attacks", async () => {
  const secret = "0x" + "11".repeat(32);
  const admin = new ethers.Wallet(secret, provider);
  await (await signers[0].sendTransaction({ to: admin.address, value: ethers.parseEther("10") })).wait();
  const r = await runPoc({ provider, admin, persist: false });
  assert.deepEqual(r.scenarios.map((s) => s.status), ["success", "success", "success", "success", "reverted", "success", "success", "reverted", "reverted", "reverted"]);
  assert.deepEqual(r.scenarios.filter((s) => s.revert).map((s) => s.revert.error), ["LotNotVerified", "NotCurrentHolder", "LotNotVerified", "SealMismatch"]);
  assert.equal(r.scenarios[3].outputs.total, 1400);
  assert.equal(new Set([r.deployer, ...Object.values(r.roles)]).size, 5);
  assert.equal(new Set(r.scenarios.map((s) => s.txHash)).size, 10);
});

test("a split lot cannot move until a lab approves the reseal", async () => {
  const { c, dist, lab, a, tx, reverts } = await verified();
  await tx(dist, "splitLot", id("L"), id("C"), 10, id("s1"), id("c"), id("s2"));
  await reverts(dist, "LotNotVerified", "transferCustody", id("C"), a.address, id("c"), 10);
  await reverts(dist, "LotNotVerified", "transferCustody", id("L"), a.address, id("s2"), 90);
  await reverts(a, "LotNotVerified", "verifyLot", id("C"), H, id("c"));
  await reverts(dist, "NotAccreditedLab", "approveReseal", id("C"), id("c"), 10);
  await reverts(lab, "SealMismatch", "approveReseal", id("C"), id("wrong"), 10);
  await reverts(lab, "QuantityMismatch", "approveReseal", id("C"), id("c"), 9);
  await reverts(lab, "LotNotPending", "attestLot", id("C"), H, id("z"));
  await tx(lab, "approveReseal", id("C"), id("c"), 10);
  await reverts(lab, "LotNotAwaitingRecheck", "approveReseal", id("C"), id("c"), 10);
  await tx(dist, "transferCustody", id("C"), a.address, id("c"), 10);
  await tx(lab, "rejectLot", id("L"), H);
  assert.equal(Number((await c.getLot(id("L"))).status), 3);
});
