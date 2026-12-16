# VeriChain

[![VeriChain CI](https://github.com/mhdridwannst/blockchain-journey/actions/workflows/ci.yml/badge.svg)](https://github.com/mhdridwannst/blockchain-journey/actions/workflows/ci.yml)

On-chain credential and document verification protocol built on Ethereum (Sepolia). VeriChain anchors SHA-256 document digests to an immutable smart contract, allowing institutions to issue and revoke credentials non-custodially while enabling third parties to verify authenticity without a crypto wallet or file storage.

- **Network:** Ethereum Sepolia Testnet (`Chain ID: 11155111`)
- **Verified Contract:** [`0x2DFb841D4a25238eA88160B0791839a33844B13F`](https://sepolia.etherscan.io/address/0x2DFb841D4a25238eA88160B0791839a33844B13F#code)

---

## Architecture

VeriChain separates write operations (issuance, revocation, governance) from read operations (public verification) to enforce a strict non-custodial security boundary:

```text
+--------------------------------------------------+
|        Frontend DApp (React / Vite / ethers)     |
|                                                  |
|  [Issuer Console]          [Public Verifier]     |
|  Client-side SHA-256       File Upload / CertID  |
|  MetaMask Signing          Event Log Explorer    |
+----------+--------------------------+------------+
           |                          |
           | Signed Write Tx          | HTTP (File / ID)
           | (Non-Custodial)          v
           |            +--------------------------+
           |            |  Verification Gateway    |
           |            |  (FastAPI / web3.py)     |
           |            |  In-memory SHA-256 only  |
           |            |  Zero private keys       |
           |            +-------------+------------+
           |                          |
           |                          | eth_call (Read-only)
           v                          v
+--------------------------------------------------+
|            Ethereum Sepolia Testnet              |
|                  VeriChain.sol                   |
|  OpenZeppelin AccessControl + Pausable           |
|  Storage-packed structs & custom errors          |
+--------------------------------------------------+
```

### Design Decisions

1. **Zero-Storage Verification:** Uploaded documents are hashed in memory (`SHA-256`) and discarded immediately. Only the 32-byte digest is compared against on-chain state.
2. **Non-Custodial Issuance:** The backend holds no private keys and cannot mutate blockchain state. All write transactions are signed directly by authorized wallets (`ISSUER_ROLE`) via MetaMask.
3. **Role-Based Access & Circuit Breaker:** Uses OpenZeppelin `AccessControl` (`DEFAULT_ADMIN_ROLE` vs. `ISSUER_ROLE`) and `Pausable` so administrators can halt issuance immediately if an issuer key is compromised.

---

## Core Components

### 1. Smart Contract (`contracts/`)

- **Compiler:** Solidity `0.8.28` with optimizer enabled (`runs: 200`).
- **Gas Optimizations:** Struct storage packing (`address` + `uint64` + `bool` in a single 32-byte slot), custom errors instead of revert strings, `unchecked` loop increments, and `batchIssueCertificates` for multi-record issuance.
- **Test Suite:** 7 automated Hardhat/Chai unit tests covering RBAC enforcement, duplicate hash prevention, batch issuance, revocation audit trails, and emergency pause behavior.

### 2. Public Verification Gateway (`backend/`)

- **Stack:** FastAPI, Uvicorn, `web3.py`, `python-dotenv`.
- **Endpoints:**
  - `GET /api/v1/health` — Node connectivity, latest Sepolia block height, and total certificate count.
  - `POST /api/v1/hash-document` — Computes the `bytes32` SHA-256 digest of an uploaded file.
  - `POST /api/v1/verify/file` — Hashes an uploaded file in memory and verifies it against Sepolia state.
  - `GET /api/v1/verify/hash/{document_hash}` — Verifies a raw `0x`-prefixed SHA-256 digest.
  - `GET /api/v1/verify/id/{cert_id}` — Looks up a credential by its 32-byte Certificate ID.

### 3. Modular Web3 Frontend (`frontend/`)

- **Architecture:** Feature-based and layered (`services/`, `hooks/`, `components/`, `utils/`, `styles/`).
- **Capabilities:**
  - Client-side SHA-256 preview prior to submission.
  - Shareable verification URLs (`?certId=0x...`), downloadable JSON cryptographic proofs, and print-ready receipts.
  - Live `On-Chain Activity` explorer querying `CertificateIssued` and `CertificateRevoked` event logs directly from Sepolia.
  - `Protocol Governance` panel automatically unlocked for `DEFAULT_ADMIN_ROLE` wallets to grant `ISSUER_ROLE` and toggle contract pause state.
  - Light, System, and Dark theme engine persisted in `localStorage`.

---

## Gas Benchmarks

Measured via `hardhat-gas-reporter` (`solc 0.8.28`, optimizer enabled, 200 runs):

| Method                        |   Min Gas |   Max Gas |             Avg Gas | Notes                           |
| ----------------------------- | --------: | --------: | ------------------: | ------------------------------- |
| `VeriChain` (Deploy)          |         — |         — |         `1,403,310` | 2.3% of block gas limit         |
| `issueCertificate`            | `170,507` | `191,032` |           `179,359` | Single credential issuance      |
| `batchIssueCertificates` (2x) |         — |         — |           `336,856` | ~`168,428` gas per record       |
| `revokeCertificate`           |         — |         — |            `35,621` | Single-slot `bool` state update |
| `grantRole`                   |         — |         — |            `51,485` | Assign `ISSUER_ROLE`            |
| `pause` / `unpause`           |         — |         — | `46,999` / `25,080` | Emergency circuit breaker       |

---

## Repository Structure

```text
verichain/
├── contracts/
│   ├── src/VeriChain.sol         # Core smart contract
│   ├── test/                     # Hardhat/Chai test suite
│   ├── scripts/deploy.js         # Sepolia deployment & Etherscan verification
│   └── hardhat.config.js
├── backend/
│   ├── main.py                   # FastAPI routes & CORS config
│   ├── blockchain.py             # web3.py contract interface & SHA-256 helpers
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   └── src/
│       ├── abi/                  # Compiled VeriChain ABI
│       ├── config/               # Environment & network constants
│       ├── services/             # FastAPI client & ethers.js contract layer
│       ├── hooks/                # useWallet, useProtocol, useTheme, useToast
│       ├── components/           # verify/, activity/, issue/, layout/, common/
│       ├── utils/                # Client-side SHA-256 & formatters
│       └── styles/               # Design tokens & modular CSS
├── docs/screenshots/             # Interface captures
└── README.md
```

---

## Local Development

### Prerequisites

- Node.js `>= 18`
- Python `>= 3.11`
- MetaMask browser extension configured for Ethereum Sepolia

### 1. Smart Contracts (Test & Deploy)

```bash
cd contracts
npm install
npx hardhat test
```

To deploy and verify on Sepolia, copy `.env.example` to `.env`, populate `SEPOLIA_RPC_URL`, `PRIVATE_KEY`, and `ETHERSCAN_API_KEY`, then run:

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

### 2. Backend API

```bash
cd backend
python -m venv .venv

# Windows (PowerShell)
.\.venv\Scripts\Activate.ps1
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload
```

Interactive OpenAPI documentation is available at `http://127.0.0.1:8000/docs`.

### 3. Frontend DApp

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173` in a browser with MetaMask connected to Sepolia.

---

## Screenshots


|                Public Verification Proof                 |                  On-Chain Activity Explorer                  |
| :------------------------------------------------------: | :----------------------------------------------------------: |
| ![Verification Proof](docs/screenshots/verify-proof.png) | ![Activity Explorer](docs/screenshots/activity-explorer.png) |

---

## License

MIT
