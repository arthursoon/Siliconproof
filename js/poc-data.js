// Generated from src/data/poc-results.json by poc/scripts/run-poc.mjs. Do not edit by hand.
// Embedded so the Sepolia records show at once, without waiting for a request.
window.POC_DATA = {
  "status": "live",
  "network": "Ethereum Sepolia",
  "chainId": 11155111,
  "explorer": "https://sepolia.etherscan.io",
  "contractAddress": "0x1D5865f224DAf891b04bC0c139f41585398E93f9",
  "deployer": "0x43ea8b32d04220Dbb72b42473e2EC1C32bee1836",
  "deployTxHash": "0x9a08c58b15b10b0e71c3174d9e62b0ea9557235f68a5c6447c489072e2a27d09",
  "deployBlock": 12441520,
  "deployedAt": "2026-12-30T07:05:48.000Z",
  "reportSha256": "0xe21a328877936623f2955ae257430f1938bb5741d2cd7f2926024ceafe3d5b7b",
  "roles": {
    "distributor": "0x04d89ed8ce94f4965d6fdF0C1d3211cB8d240Ae2",
    "lab": "0x130E1e48106C2E8CaDbCa6C1f68Eb43f63eB6A49",
    "broker": "0x67a48F9d6cFFCb1df3b17B7a690F29693ef65E8a",
    "buyer": "0xd41455838821ff773cDa1691A71c509E4A50d2A8"
  },
  "setup": [
    {
      "label": "Fund distributor wallet",
      "txHash": "0x3e027aa2290f3cae0a7b4716aa4b9ce2a9cc4bb2a9d68e6b92c39089c38ec649",
      "blockNumber": 12441521,
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x3e027aa2290f3cae0a7b4716aa4b9ce2a9cc4bb2a9d68e6b92c39089c38ec649"
    },
    {
      "label": "Fund lab wallet",
      "txHash": "0x2fdd543bd6374f65df22e78b78e97dffd5b3f0912c72684524161c3809045ae2",
      "blockNumber": 12441522,
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x2fdd543bd6374f65df22e78b78e97dffd5b3f0912c72684524161c3809045ae2"
    },
    {
      "label": "Fund broker wallet",
      "txHash": "0xa3da447a3c0e911c812e835090a0b50764fd0f386b88f14ecac5bc03fd39987a",
      "blockNumber": 12441523,
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0xa3da447a3c0e911c812e835090a0b50764fd0f386b88f14ecac5bc03fd39987a"
    },
    {
      "label": "Fund buyer wallet",
      "txHash": "0x541919185883fdcbed0000eb9f16f2207570c452cfda0ba87f448753a397c808",
      "blockNumber": 12441524,
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x541919185883fdcbed0000eb9f16f2207570c452cfda0ba87f448753a397c808"
    },
    {
      "label": "Authorize distributor",
      "txHash": "0x2b336996fa5bf6fdbbb4742b372442b60cbfdcfbaf6d9f445ae983cb17e9d31b",
      "blockNumber": 12441525,
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x2b336996fa5bf6fdbbb4742b372442b60cbfdcfbaf6d9f445ae983cb17e9d31b"
    },
    {
      "label": "Accredit lab",
      "txHash": "0xa097d71a69d1ddb4ee881e7a8478de2d3987de1d1ef3c4b6733f12bfd998ca0d",
      "blockNumber": 12441528,
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0xa097d71a69d1ddb4ee881e7a8478de2d3987de1d1ef3c4b6733f12bfd998ca0d"
    },
    {
      "label": "Lab checks the remaining 1,399",
      "txHash": "0x908dc6f874a98f07bcdd505a2d41b55f9971989663d32ca698375253169bf33f",
      "blockNumber": 12441535,
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x908dc6f874a98f07bcdd505a2d41b55f9971989663d32ca698375253169bf33f"
    },
    {
      "label": "Register suspect lot LOT-C2",
      "txHash": "0x6d759a90375a67ec1bfaef4ee5fad2c1ba9dda8e3317a0d619edc8077b29a6d0",
      "blockNumber": 12441540,
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x6d759a90375a67ec1bfaef4ee5fad2c1ba9dda8e3317a0d619edc8077b29a6d0"
    },
    {
      "label": "Lab rejects LOT-C2",
      "txHash": "0xd87c8dd1897584536cf971e440ceb6e798d7e46fa07fe18f461114df05bc67c3",
      "blockNumber": 12441541,
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0xd87c8dd1897584536cf971e440ceb6e798d7e46fa07fe18f461114df05bc67c3"
    }
  ],
  "scenarios": [
    {
      "id": 1,
      "key": "register",
      "type": "valid",
      "actor": "Independent distributor",
      "title": "Register open-market lot",
      "summary": "A distributor lists 1,400 units bought on the open market. The lot starts as verification_required and cannot be transferred.",
      "function": "registerLot",
      "from": "0x04d89ed8ce94f4965d6fdF0C1d3211cB8d240Ae2",
      "inputs": {
        "lotId": "LOT-A7",
        "part": "DEMO-MCU-32F4",
        "quantity": 1400,
        "sealId": "SEAL-1666F-56673-4306A-22464"
      },
      "outputs": {
        "status": "verification_required",
        "holder": "0x04d89ed8ce94f4965d6fdF0C1d3211cB8d240Ae2",
        "quantity": 1400
      },
      "revert": null,
      "status": "success",
      "txHash": "0x2c9a8482bd9ad30b2e37489318429c346b083a5952a046cee8879c9a0b36dbd5",
      "blockNumber": 12441529,
      "gasUsed": "1124760",
      "timestamp": "2026-12-30T07:08:12.000Z",
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x2c9a8482bd9ad30b2e37489318429c346b083a5952a046cee8879c9a0b36dbd5"
    },
    {
      "id": 2,
      "key": "attest",
      "type": "valid",
      "actor": "Accredited lab",
      "title": "Lab attests report hash",
      "summary": "The lab anchors the SHA-256 of its encrypted report, applies its own seal, and moves the lot to verified.",
      "function": "attestLot",
      "from": "0x130E1e48106C2E8CaDbCa6C1f68Eb43f63eB6A49",
      "inputs": {
        "lotId": "LOT-A7",
        "reportSha256": "0xe21a328877936623f2955ae257430f1938bb5741d2cd7f2926024ceafe3d5b7b",
        "newSealId": "SEAL-4DC21-63576-F02C1-F0D16"
      },
      "outputs": {
        "status": "verified",
        "holder": "0x04d89ed8ce94f4965d6fdF0C1d3211cB8d240Ae2",
        "quantity": 1400
      },
      "revert": null,
      "status": "success",
      "txHash": "0x8c74fdb0fb0129791c2b2ee7239163f9194c7ccf91f63e8e2628a3a064aff34b",
      "blockNumber": 12441530,
      "gasUsed": "622577",
      "timestamp": "2026-12-30T07:08:24.000Z",
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x8c74fdb0fb0129791c2b2ee7239163f9194c7ccf91f63e8e2628a3a064aff34b"
    },
    {
      "id": 3,
      "key": "transfer",
      "type": "valid",
      "actor": "Independent distributor",
      "title": "Sealed custody transfer",
      "summary": "Custody passes to a broker only because the seal ID and the full quantity match the registry.",
      "function": "transferCustody",
      "from": "0x04d89ed8ce94f4965d6fdF0C1d3211cB8d240Ae2",
      "inputs": {
        "lotId": "LOT-A7",
        "to": "0x67a48F9d6cFFCb1df3b17B7a690F29693ef65E8a",
        "presentedSealId": "SEAL-4DC21-63576-F02C1-F0D16",
        "quantity": 1400
      },
      "outputs": {
        "status": "verified",
        "holder": "0x67a48F9d6cFFCb1df3b17B7a690F29693ef65E8a",
        "quantity": 1400
      },
      "revert": null,
      "status": "success",
      "txHash": "0x7dcc0af523286db4912fef5a99849ac1ba29f5375054710a5ab87d2c95f2acc8",
      "blockNumber": 12441531,
      "gasUsed": "491085",
      "timestamp": "2026-12-30T07:08:36.000Z",
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x7dcc0af523286db4912fef5a99849ac1ba29f5375054710a5ab87d2c95f2acc8"
    },
    {
      "id": 4,
      "key": "split",
      "type": "valid",
      "actor": "Broker",
      "title": "Split to a single chip",
      "summary": "One chip leaves the 1,400-unit lot as its own child record. The parent drops to 1,399, so the total is conserved.",
      "function": "splitLot",
      "from": "0x67a48F9d6cFFCb1df3b17B7a690F29693ef65E8a",
      "inputs": {
        "parentLotId": "LOT-A7",
        "childLotId": "LOT-A7-1",
        "childQuantity": 1,
        "presentedSealId": "SEAL-4DC21-63576-F02C1-F0D16",
        "childSealId": "SEAL-C7F99-1C696-017C7-478E5",
        "newParentSealId": "SEAL-AF11A-3830B-DA50B-65E01"
      },
      "outputs": {
        "parentRemaining": 1399,
        "childQuantity": 1,
        "total": 1400,
        "childStatus": "recheck_required",
        "parentStatus": "recheck_required"
      },
      "revert": null,
      "status": "success",
      "txHash": "0xa78164f25e2011a505c36c451bbf567ed90df304c2b7aecaf268669192b57da8",
      "blockNumber": 12441532,
      "gasUsed": "1950107",
      "timestamp": "2026-12-30T07:08:48.000Z",
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0xa78164f25e2011a505c36c451bbf567ed90df304c2b7aecaf268669192b57da8"
    },
    {
      "id": 5,
      "key": "unchecked",
      "type": "blocked",
      "actor": "Broker",
      "title": "Sell before the re-check",
      "summary": "The box was opened and resealed. The broker tries to sell the chip before any lab has checked it, and the status check blocks the sale.",
      "function": "transferCustody",
      "from": "0x67a48F9d6cFFCb1df3b17B7a690F29693ef65E8a",
      "inputs": {
        "lotId": "LOT-A7-1",
        "to": "0xd41455838821ff773cDa1691A71c509E4A50d2A8",
        "presentedSealId": "SEAL-C7F99-1C696-017C7-478E5",
        "quantity": 1
      },
      "outputs": {
        "revertedWith": "LotNotVerified"
      },
      "revert": {
        "error": "LotNotVerified",
        "args": {
          "lotId": "0xad9325760413954d61ac1efe38f8609dc799355ebcea0a7902ff499eac1b2b7b",
          "status": "4"
        }
      },
      "status": "reverted",
      "txHash": "0x2f044f890314b5ed6bd444debbeaf5c2cd2fb5f1e1c7c90f1955779eea9c8f9a",
      "blockNumber": 12441533,
      "gasUsed": "23448",
      "timestamp": "2026-12-30T07:09:00.000Z",
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x2f044f890314b5ed6bd444debbeaf5c2cd2fb5f1e1c7c90f1955779eea9c8f9a"
    },
    {
      "id": 6,
      "key": "reseal",
      "type": "valid",
      "actor": "Accredited lab",
      "title": "Lab checks the reseal",
      "summary": "The lab confirms the new seal and count on the split-off chip. Only now can it be sold.",
      "function": "approveReseal",
      "from": "0x130E1e48106C2E8CaDbCa6C1f68Eb43f63eB6A49",
      "inputs": {
        "lotId": "LOT-A7-1",
        "presentedSealId": "SEAL-C7F99-1C696-017C7-478E5",
        "quantity": 1
      },
      "outputs": {
        "status": "verified",
        "holder": "0x67a48F9d6cFFCb1df3b17B7a690F29693ef65E8a",
        "quantity": 1
      },
      "revert": null,
      "status": "success",
      "txHash": "0x4ecc0833062620f567a878e8d9d39696274b5523db4fccf1ffd7cce023930358",
      "blockNumber": 12441534,
      "gasUsed": "491856",
      "timestamp": "2026-12-30T07:09:24.000Z",
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x4ecc0833062620f567a878e8d9d39696274b5523db4fccf1ffd7cce023930358"
    },
    {
      "id": 7,
      "key": "verify",
      "type": "valid",
      "actor": "Buyer",
      "title": "Buyer verifies the chip",
      "summary": "A buyer checks one chip against its report hash and seal, and sees its lab attestation and full custody lineage.",
      "function": "recordVerification",
      "from": "0xd41455838821ff773cDa1691A71c509E4A50d2A8",
      "inputs": {
        "lotId": "LOT-A7-1",
        "reportSha256": "0xe21a328877936623f2955ae257430f1938bb5741d2cd7f2926024ceafe3d5b7b",
        "sealId": "SEAL-C7F99-1C696-017C7-478E5"
      },
      "outputs": {
        "status": "verified",
        "lab": "0x130E1e48106C2E8CaDbCa6C1f68Eb43f63eB6A49",
        "reportMatches": true,
        "custodyEvents": 6
      },
      "revert": null,
      "status": "success",
      "txHash": "0xb65051c1bc0891b2b376e9623016c821781c8c2f853edcc43240c27e6c327c8c",
      "blockNumber": 12441536,
      "gasUsed": "103137",
      "timestamp": "2026-12-30T07:09:48.000Z",
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0xb65051c1bc0891b2b376e9623016c821781c8c2f853edcc43240c27e6c327c8c"
    },
    {
      "id": 8,
      "key": "unauthorized",
      "type": "blocked",
      "actor": "Independent distributor (no longer the holder)",
      "title": "Unauthorized seller transfer",
      "summary": "The distributor already sold this lot to the broker, then tries to sell it again with valid seal details. The holder check rejects it.",
      "function": "transferCustody",
      "from": "0x04d89ed8ce94f4965d6fdF0C1d3211cB8d240Ae2",
      "inputs": {
        "lotId": "LOT-A7",
        "to": "0xd41455838821ff773cDa1691A71c509E4A50d2A8",
        "presentedSealId": "SEAL-AF11A-3830B-DA50B-65E01",
        "quantity": 1399
      },
      "outputs": {
        "revertedWith": "NotCurrentHolder"
      },
      "revert": {
        "error": "NotCurrentHolder",
        "args": {
          "caller": "0x04d89ed8ce94f4965d6fdF0C1d3211cB8d240Ae2",
          "holder": "0x67a48F9d6cFFCb1df3b17B7a690F29693ef65E8a"
        }
      },
      "status": "reverted",
      "txHash": "0xe016db6a4caaba6b794dcbf733d0ee94dd4b9a02838df1c64238d141738c1290",
      "blockNumber": 12441537,
      "gasUsed": "23448",
      "timestamp": "2026-12-30T07:10:00.000Z",
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0xe016db6a4caaba6b794dcbf733d0ee94dd4b9a02838df1c64238d141738c1290"
    },
    {
      "id": 9,
      "key": "rejected",
      "type": "blocked",
      "actor": "Independent distributor",
      "title": "Resale of a scrapped lot",
      "summary": "The lab rejected this lot for scrap. Its holder tries to sell it anyway, and the status check blocks the sale.",
      "function": "transferCustody",
      "from": "0x04d89ed8ce94f4965d6fdF0C1d3211cB8d240Ae2",
      "inputs": {
        "lotId": "LOT-C2",
        "to": "0xd41455838821ff773cDa1691A71c509E4A50d2A8",
        "presentedSealId": "SEAL-4D0F0-69C62-938B3-A7459",
        "quantity": 160
      },
      "outputs": {
        "revertedWith": "LotNotVerified"
      },
      "revert": {
        "error": "LotNotVerified",
        "args": {
          "lotId": "0xa1456dbfa4716e2e1b120e3e11ce429cc2590c8f6c9cb7f70b54e6277a477a9a",
          "status": "3"
        }
      },
      "status": "reverted",
      "txHash": "0x50d7901e4d7d47dcad59fa6529b436da16413f19b3a60b59f1741aa93729e91c",
      "blockNumber": 12441542,
      "gasUsed": "23448",
      "timestamp": "2026-12-30T07:11:00.000Z",
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x50d7901e4d7d47dcad59fa6529b436da16413f19b3a60b59f1741aa93729e91c"
    },
    {
      "id": 10,
      "key": "seal",
      "type": "blocked",
      "actor": "Broker",
      "title": "Broken seal and short quantity",
      "summary": "The real holder ships with a broken seal and 200 units missing. The seal check fails first and stops the transfer.",
      "function": "transferCustody",
      "from": "0x67a48F9d6cFFCb1df3b17B7a690F29693ef65E8a",
      "inputs": {
        "lotId": "LOT-A7",
        "to": "0xd41455838821ff773cDa1691A71c509E4A50d2A8",
        "presentedSealId": "SEAL-29A30-E9790-BC371-BC376",
        "quantity": 1199,
        "registeredQuantity": 1399
      },
      "outputs": {
        "revertedWith": "SealMismatch"
      },
      "revert": {
        "error": "SealMismatch",
        "args": {
          "expected": "0xff6b53e6843157864760494954018cf294acbb9100379fd48823799a3242eed2",
          "presented": "0x7ff5bd420bdc77df7bae3bb346a73c273bc7c3ddccff189a71ec2d48e41f7965"
        }
      },
      "status": "reverted",
      "txHash": "0xa40842babdc67579f897ec2cd3e0f22fe6352e48cb40b0268be1e32628fa17d8",
      "blockNumber": 12441543,
      "gasUsed": "23448",
      "timestamp": "2026-12-30T07:11:24.000Z",
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0xa40842babdc67579f897ec2cd3e0f22fe6352e48cb40b0268be1e32628fa17d8"
    }
  ]
};
