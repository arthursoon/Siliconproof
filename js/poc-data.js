// Generated from src/data/poc-results.json by poc/scripts/run-poc.mjs. Do not edit by hand.
// Embedded so the Sepolia records show at once, without waiting for a request.
window.POC_DATA = {
  "status": "live",
  "network": "Ethereum Sepolia",
  "chainId": 11155111,
  "explorer": "https://sepolia.etherscan.io",
  "contractAddress": "0xAFe1082EE8a9AFb16Ba735891493fFeDBa4B9cFD",
  "deployer": "0x43ea8b32d04220Dbb72b42473e2EC1C32bee1836",
  "deployTxHash": "0x9e4ca22ac2aba395caf771349700816e66d16cd48d3149f3082c73aae9870a84",
  "deployBlock": 12429211,
  "deployedAt": "2026-12-28T10:00:48.000Z",
  "reportSha256": "0xe21a328877936623f2955ae257430f1938bb5741d2cd7f2926024ceafe3d5b7b",
  "roles": {
    "distributor": "0xd93277557495b0a14adFcBff1267addC34c71deF",
    "lab": "0xF3a28Ae577c0E57fe12bAA512935f6112d447bDc",
    "broker": "0xf93341A7bC61C205358376Dc015B4B49D748b570",
    "buyer": "0xb084029614fCFe4095A6718ed8fC9Ee282011807"
  },
  "setup": [
    {
      "label": "Fund distributor wallet",
      "txHash": "0x2b331ccdfdc0e4b7441c14e0ba11ab87b94654555b03dd557f4c9ae3eca9e2b6",
      "blockNumber": 12429212,
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x2b331ccdfdc0e4b7441c14e0ba11ab87b94654555b03dd557f4c9ae3eca9e2b6"
    },
    {
      "label": "Fund lab wallet",
      "txHash": "0x6c5d7358246bd24bc954e5deb0ec772e06e33222188b261b97d2aa28beedaadc",
      "blockNumber": 12429213,
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x6c5d7358246bd24bc954e5deb0ec772e06e33222188b261b97d2aa28beedaadc"
    },
    {
      "label": "Fund broker wallet",
      "txHash": "0x18d0676ba3e8d77a1c52f33615e8e169e0a6fd420c57ae6dbec367b16da11d99",
      "blockNumber": 12429214,
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x18d0676ba3e8d77a1c52f33615e8e169e0a6fd420c57ae6dbec367b16da11d99"
    },
    {
      "label": "Fund buyer wallet",
      "txHash": "0x7ac287655f535025512c8a5935ab85248bc6089fbc1a8ac1ec302f79e2420dab",
      "blockNumber": 12429215,
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x7ac287655f535025512c8a5935ab85248bc6089fbc1a8ac1ec302f79e2420dab"
    },
    {
      "label": "Authorize distributor",
      "txHash": "0x27bd5375a837cc8ed04380be09ee7fc054233acc5fc3017addc2437fc18764f9",
      "blockNumber": 12429216,
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x27bd5375a837cc8ed04380be09ee7fc054233acc5fc3017addc2437fc18764f9"
    },
    {
      "label": "Accredit lab",
      "txHash": "0xe286ad9c62ee45b2e0a96e99fdcde74c0cec6ae550b92d97d4ff8267481affa3",
      "blockNumber": 12429217,
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0xe286ad9c62ee45b2e0a96e99fdcde74c0cec6ae550b92d97d4ff8267481affa3"
    },
    {
      "label": "Register suspect lot LOT-C2",
      "txHash": "0xd241933e0e7aaf096190fbd2aec75df3424f58fb5627f9f5335e5420ba016eb5",
      "blockNumber": 12429224,
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0xd241933e0e7aaf096190fbd2aec75df3424f58fb5627f9f5335e5420ba016eb5"
    },
    {
      "label": "Lab rejects LOT-C2",
      "txHash": "0x7f4c8d0a3415a90f53f0c347e8cab41e5f4c9b549a3ae43e68d231be48739c55",
      "blockNumber": 12429225,
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x7f4c8d0a3415a90f53f0c347e8cab41e5f4c9b549a3ae43e68d231be48739c55"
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
      "from": "0xd93277557495b0a14adFcBff1267addC34c71deF",
      "inputs": {
        "lotId": "LOT-A7",
        "part": "DEMO-MCU-32F4",
        "quantity": 1400,
        "sealId": "SEAL-417007"
      },
      "outputs": {
        "status": "verification_required",
        "holder": "0xd93277557495b0a14adFcBff1267addC34c71deF",
        "quantity": 1400
      },
      "revert": null,
      "status": "success",
      "txHash": "0x55225ca980a249a5077dabafa974e035eed881e8ba432951ca70b33cc07b3cf2",
      "blockNumber": 12429218,
      "gasUsed": "1124772",
      "timestamp": "2026-12-28T10:02:12.000Z",
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x55225ca980a249a5077dabafa974e035eed881e8ba432951ca70b33cc07b3cf2"
    },
    {
      "id": 2,
      "key": "attest",
      "type": "valid",
      "actor": "Accredited lab",
      "title": "Lab attests report hash",
      "summary": "The lab anchors the SHA-256 of its encrypted report, applies its own seal, and moves the lot to verified.",
      "function": "attestLot",
      "from": "0xF3a28Ae577c0E57fe12bAA512935f6112d447bDc",
      "inputs": {
        "lotId": "LOT-A7",
        "reportSha256": "0xe21a328877936623f2955ae257430f1938bb5741d2cd7f2926024ceafe3d5b7b",
        "newSealId": "SEAL-417008"
      },
      "outputs": {
        "status": "verified",
        "holder": "0xd93277557495b0a14adFcBff1267addC34c71deF",
        "quantity": 1400
      },
      "revert": null,
      "status": "success",
      "txHash": "0xa61318c450025cd1d9e043db432669272de64bdda4bd330052a8222f2be60a70",
      "blockNumber": 12429219,
      "gasUsed": "622331",
      "timestamp": "2026-12-28T10:02:24.000Z",
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0xa61318c450025cd1d9e043db432669272de64bdda4bd330052a8222f2be60a70"
    },
    {
      "id": 3,
      "key": "transfer",
      "type": "valid",
      "actor": "Independent distributor",
      "title": "Sealed custody transfer",
      "summary": "Custody passes to a broker only because the seal ID and the full quantity match the registry.",
      "function": "transferCustody",
      "from": "0xd93277557495b0a14adFcBff1267addC34c71deF",
      "inputs": {
        "lotId": "LOT-A7",
        "to": "0xf93341A7bC61C205358376Dc015B4B49D748b570",
        "presentedSealId": "SEAL-417008",
        "quantity": 1400
      },
      "outputs": {
        "status": "verified",
        "holder": "0xf93341A7bC61C205358376Dc015B4B49D748b570",
        "quantity": 1400
      },
      "revert": null,
      "status": "success",
      "txHash": "0xd20a3ee9308eb9e79997095902045d131e1db3f6c2bbf5d43de3ec7cc21cead2",
      "blockNumber": 12429220,
      "gasUsed": "491097",
      "timestamp": "2026-12-28T10:02:36.000Z",
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0xd20a3ee9308eb9e79997095902045d131e1db3f6c2bbf5d43de3ec7cc21cead2"
    },
    {
      "id": 4,
      "key": "split",
      "type": "valid",
      "actor": "Broker",
      "title": "Split to a single chip",
      "summary": "One chip leaves the 1,400-unit lot as its own child record. The parent drops to 1,399, so the total is conserved.",
      "function": "splitLot",
      "from": "0xf93341A7bC61C205358376Dc015B4B49D748b570",
      "inputs": {
        "parentLotId": "LOT-A7",
        "childLotId": "LOT-A7-1",
        "childQuantity": 1,
        "presentedSealId": "SEAL-417008",
        "childSealId": "SEAL-417010",
        "newParentSealId": "SEAL-417009"
      },
      "outputs": {
        "parentRemaining": 1399,
        "childQuantity": 1,
        "total": 1400,
        "childStatus": "verified"
      },
      "revert": null,
      "status": "success",
      "txHash": "0xf2ecb1ffff525d2162c62cb7d94450e4a12b15b266c2ef55dd584673db96d5ce",
      "blockNumber": 12429221,
      "gasUsed": "1939970",
      "timestamp": "2026-12-28T10:02:48.000Z",
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0xf2ecb1ffff525d2162c62cb7d94450e4a12b15b266c2ef55dd584673db96d5ce"
    },
    {
      "id": 5,
      "key": "verify",
      "type": "valid",
      "actor": "Buyer",
      "title": "Buyer verifies the chip",
      "summary": "A buyer checks one chip against its report hash and seal, and sees its lab attestation and full custody lineage.",
      "function": "recordVerification",
      "from": "0xb084029614fCFe4095A6718ed8fC9Ee282011807",
      "inputs": {
        "lotId": "LOT-A7-1",
        "reportSha256": "0xe21a328877936623f2955ae257430f1938bb5741d2cd7f2926024ceafe3d5b7b",
        "sealId": "SEAL-417010"
      },
      "outputs": {
        "status": "verified",
        "lab": "0xF3a28Ae577c0E57fe12bAA512935f6112d447bDc",
        "reportMatches": true,
        "custodyEvents": 5
      },
      "revert": null,
      "status": "success",
      "txHash": "0x800795121ccee5d00167932ab6bf13513904970b19dd0559ec0ac1c1a668049f",
      "blockNumber": 12429222,
      "gasUsed": "93583",
      "timestamp": "2026-12-28T10:03:00.000Z",
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x800795121ccee5d00167932ab6bf13513904970b19dd0559ec0ac1c1a668049f"
    },
    {
      "id": 6,
      "key": "unauthorized",
      "type": "blocked",
      "actor": "Independent distributor (no longer the holder)",
      "title": "Unauthorized seller transfer",
      "summary": "The distributor already sold this lot to the broker, then tries to sell it again with valid seal details. The holder check rejects it.",
      "function": "transferCustody",
      "from": "0xd93277557495b0a14adFcBff1267addC34c71deF",
      "inputs": {
        "lotId": "LOT-A7",
        "to": "0xb084029614fCFe4095A6718ed8fC9Ee282011807",
        "presentedSealId": "SEAL-417009",
        "quantity": 1399
      },
      "outputs": {
        "revertedWith": "NotCurrentHolder"
      },
      "revert": {
        "error": "NotCurrentHolder",
        "args": {
          "caller": "0xd93277557495b0a14adFcBff1267addC34c71deF",
          "holder": "0xf93341A7bC61C205358376Dc015B4B49D748b570"
        }
      },
      "status": "reverted",
      "txHash": "0xb1b819889dcaface4f3fe0010c639b82ac6b5be021bb331fbf55e1f44f19e7b3",
      "blockNumber": 12429223,
      "gasUsed": "23448",
      "timestamp": "2026-12-28T10:03:12.000Z",
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0xb1b819889dcaface4f3fe0010c639b82ac6b5be021bb331fbf55e1f44f19e7b3"
    },
    {
      "id": 7,
      "key": "rejected",
      "type": "blocked",
      "actor": "Independent distributor",
      "title": "Resale of a scrapped lot",
      "summary": "The lab rejected this lot for scrap. Its holder tries to sell it anyway, and the status check blocks the sale.",
      "function": "transferCustody",
      "from": "0xd93277557495b0a14adFcBff1267addC34c71deF",
      "inputs": {
        "lotId": "LOT-C2",
        "to": "0xb084029614fCFe4095A6718ed8fC9Ee282011807",
        "presentedSealId": "SEAL-552190",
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
      "txHash": "0x0518f9b0d77f71af8fd76e11cda1fdf37fdd583cb0508d23aee33c32f47f8b8c",
      "blockNumber": 12429226,
      "gasUsed": "23448",
      "timestamp": "2026-12-28T10:04:00.000Z",
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x0518f9b0d77f71af8fd76e11cda1fdf37fdd583cb0508d23aee33c32f47f8b8c"
    },
    {
      "id": 8,
      "key": "seal",
      "type": "blocked",
      "actor": "Broker",
      "title": "Broken seal and short quantity",
      "summary": "The real holder ships with a broken seal and 200 units missing. The seal check fails first and stops the transfer.",
      "function": "transferCustody",
      "from": "0xf93341A7bC61C205358376Dc015B4B49D748b570",
      "inputs": {
        "lotId": "LOT-A7",
        "to": "0xb084029614fCFe4095A6718ed8fC9Ee282011807",
        "presentedSealId": "SEAL-000000",
        "quantity": 1199,
        "registeredQuantity": 1399
      },
      "outputs": {
        "revertedWith": "SealMismatch"
      },
      "revert": {
        "error": "SealMismatch",
        "args": {
          "expected": "0xb24f40ea2ac632878b96e0d1fa75a8b965448fa857437576c4cf3b418b5b0c41",
          "presented": "0x8c383d728c75e3ad688d15af0d73dd018ab651bdb43a64ea9e79296d625bb6a2"
        }
      },
      "status": "reverted",
      "txHash": "0x6652155f7c7ff03be8ee52d73e11b85e394aba4d635c93f10d0933539ab4935e",
      "blockNumber": 12429227,
      "gasUsed": "23448",
      "timestamp": "2026-12-28T10:04:12.000Z",
      "etherscanUrl": "https://sepolia.etherscan.io/tx/0x6652155f7c7ff03be8ee52d73e11b85e394aba4d635c93f10d0933539ab4935e"
    }
  ]
};
