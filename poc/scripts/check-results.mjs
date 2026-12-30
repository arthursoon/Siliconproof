// Compares src/data/poc-results.json with Sepolia itself. Read-only, no key needed.
import { ethers } from "ethers";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url));
const r = JSON.parse(read("src/data/poc-results.json"));
const url = process.argv[2] ?? "https://ethereum-sepolia-rpc.publicnode.com";
const provider = new ethers.JsonRpcProvider(url, 11155111, { staticNetwork: true });
const fail = []; const must = (ok, m) => { if (!ok) fail.push(m); };
must(JSON.stringify(JSON.parse(read("js/poc-data.js").toString().split("window.POC_DATA = ")[1].trim().slice(0, -1))) === JSON.stringify(r), "js/poc-data.js differs from poc-results.json");
const page = read("explorer.html").toString();
for (const s of r.scenarios) must(page.includes(`data-copy="${s.txHash}"`) && page.includes(s.etherscanUrl), `explorer.html is missing the row for ${s.key}`);
must(page.includes(r.contractAddress), "explorer.html shows a different contract address");
must(r.status === "live" && r.scenarios.length === 10, "expected 10 live scenarios");
if (!fail.length) {
  must((await provider.getCode(r.contractAddress)).length > 2, "no contract code at address");
  must("0x" + createHash("sha256").update(read("poc/evidence/lab-report-LOT-A7.enc")).digest("hex") === r.reportSha256, "report file does not match its hash");
  await Promise.all(r.scenarios.map(async (s) => {
    const t = await provider.getTransactionReceipt(s.txHash);
    must(t, `${s.id}: not found`); if (!t) return;
    must(t.to === r.contractAddress && t.from === s.from && t.blockNumber === s.blockNumber, `${s.id}: receipt does not match`);
    must(t.status === (s.type === "blocked" ? 0 : 1), `${s.id}: wrong status ${t.status}`);
    must(s.etherscanUrl === `https://sepolia.etherscan.io/tx/${s.txHash}` && /^0x[0-9a-f]{64}$/.test(s.txHash), `${s.id}: bad link`);
    console.log(`${s.id} ${s.key.padEnd(13)} ${t.status ? "success " : "reverted"} ${s.etherscanUrl}`);
  }));
}
console.log(fail.length ? `FAILED\n${fail.join("\n")}` : "All results match Sepolia."); process.exit(fail.length ? 1 : 0);
