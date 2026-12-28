# Sepolia proof of concept

Contract, tests and deploy script for `SiliconProofRegistry`. This folder is separate from the website, which stays plain HTML with no build step. All lots and companies are simulated; the transactions are real Sepolia transactions.

```sh
cd poc
npm install
npm test          # local chain, no key needed
npm run sepolia   # needs ../.env with a funded PRIVATE_KEY (see ../.env.example)
npm run check     # compares ../src/data/poc-results.json with Sepolia
```

`npm run sepolia` deploys the contract, then creates and funds four new wallets (distributor, lab, broker, buyer). Their keys live only in memory. The deployer acts as the consortium admin that authorizes the distributor and accredits the lab.

| # | Sender | Call | Result |
|---|---|---|---|
| 1 | Distributor | `registerLot` LOT-A7, 1,400 chips | `verification_required` |
| 2 | Lab | `attestLot` with the encrypted report's SHA-256 | `verified` |
| 3 | Distributor | `transferCustody` to the broker | Holder changes |
| 4 | Broker | `splitLot` 1 chip into LOT-A7-1 | 1,399 + 1 = 1,400 |
| 5 | Buyer | `recordVerification` on LOT-A7-1 | Receipt event |
| 6 | Distributor, after selling | `transferCustody` LOT-A7 | Reverts: `NotCurrentHolder` |
| 7 | Distributor | `transferCustody` LOT-C2, rejected by the lab | Reverts: `LotNotVerified` |
| 8 | Broker | `transferCustody` with a wrong seal and 200 chips missing | Reverts: `SealMismatch` |

Valid calls use a live gas estimate, because Sepolia charges far more for new state than a local chain. Attacks 6 to 8 use a fixed gas limit, which skips gas estimation so the failed transactions are still mined.

`verifyLot` is the free read-only buyer check. `recordVerification` runs the same check and leaves a transaction. A passing check shows that a lot has valid accredited-lab evidence and an unbroken chain of custody. It is not a guarantee that every chip is authentic.

`evidence/lab-report-LOT-A7.enc` is a demonstration report, not one issued by a real laboratory.
