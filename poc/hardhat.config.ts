import { defineConfig } from "hardhat/config";

// Live Sepolia transactions are sent by scripts/run-poc.mjs, which reads .env itself.
export default defineConfig({
  solidity: {
    version: "0.8.28",
    settings: { optimizer: { enabled: true, runs: 200 }, evmVersion: "cancun" },
  },
  // Match a real chain: a reverted transaction is mined with status 0 instead of throwing.
  networks: { default: { type: "edr-simulated", throwOnTransactionFailures: false } },
});
