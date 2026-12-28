// Deploys to Sepolia and mines all eight scenarios. Usage, from poc/: npm run sepolia
import { ethers } from "ethers";
import { writeFileSync } from "node:fs";
import { roleStipend, runPoc } from "./poc-lib.mjs";

const root = (p) => new URL(`../../${p}`, import.meta.url);
try { process.loadEnvFile(root(".env")); } catch {}
const FALLBACK = "https://ethereum-sepolia-rpc.publicnode.com";
const secret = process.env.PRIVATE_KEY?.trim();
if (!secret) throw new Error("PRIVATE_KEY missing from .env");

async function connect() {
  for (const url of [process.env.SEPOLIA_RPC_URL, FALLBACK].filter(Boolean)) {
    try {
      const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }) });
      if (BigInt((await res.json()).result) === 11155111n) return new ethers.JsonRpcProvider(url, 11155111, { staticNetwork: true });
    } catch {}
    console.log("RPC did not answer as Sepolia, trying the next one");
  }
  throw new Error("No working Sepolia RPC");
}
const provider = await connect();
const admin = new ethers.Wallet(secret.startsWith("0x") ? secret : `0x${secret}`, provider);
const balance = await provider.getBalance(admin.address);
const need = (await roleStipend(provider)) * 7n; // four stipends, plus deployment and setup
console.log(`deployer ${admin.address} balance ${ethers.formatEther(balance)} ETH, needs about ${ethers.formatEther(need)}`);
if (balance < need) { console.error("Not enough Sepolia ETH. Fund the deployer and run again."); process.exit(2); }

const result = await runPoc({ provider, admin, persist: true, log: console.log });
const json = JSON.stringify({
  status: "live", network: "Ethereum Sepolia", chainId: 11155111, explorer: "https://sepolia.etherscan.io", ...result,
}, null, 2);
writeFileSync(root("src/data/poc-results.json"), json + "\n");
writeFileSync(root("js/poc-data.js"), `// Generated from src/data/poc-results.json by poc/scripts/run-poc.mjs. Do not edit by hand.
// Embedded so the Sepolia records show at once, without waiting for a request.
window.POC_DATA = ${json};\n`);
console.log("wrote src/data/poc-results.json and js/poc-data.js");
process.exit(0);
