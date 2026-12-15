import { ethers } from "ethers";
import VeriChainArtifact from "../abi/VeriChain.json";
import {
  CONTRACT_ADDRESS,
  SEPOLIA_CHAIN_ID_DEC,
  SEPOLIA_CHAIN_ID_HEX,
  SEPOLIA_RPC_URL,
} from "../config/env";

function getReadProvider() {
  return new ethers.JsonRpcProvider(SEPOLIA_RPC_URL);
}

export function getReadContract() {
  return new ethers.Contract(
    CONTRACT_ADDRESS,
    VeriChainArtifact.abi,
    getReadProvider(),
  );
}

export async function getWriteContract() {
  if (!window.ethereum) throw new Error("MetaMask tidak terdeteksi.");
  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  return new ethers.Contract(CONTRACT_ADDRESS, VeriChainArtifact.abi, signer);
}

export async function connectSepoliaWallet() {
  if (!window.ethereum) {
    throw new Error(
      "MetaMask tidak terdeteksi di profil browser ini. Buka di jendela browser yang terpasang MetaMask.",
    );
  }

  const provider = new ethers.BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);

  const network = await provider.getNetwork();
  if (network.chainId !== SEPOLIA_CHAIN_ID_DEC) {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: SEPOLIA_CHAIN_ID_HEX }],
    });
  }

  const syncedProvider = new ethers.BrowserProvider(window.ethereum);
  const signer = await syncedProvider.getSigner();
  return signer.getAddress();
}

export async function checkWalletRoles(address) {
  const contract = getReadContract();
  const [issuerRole, adminRole] = await Promise.all([
    contract.ISSUER_ROLE(),
    contract.DEFAULT_ADMIN_ROLE(),
  ]);
  const [isIssuer, isAdmin] = await Promise.all([
    contract.hasRole(issuerRole, address),
    contract.hasRole(adminRole, address),
  ]);
  return { isIssuer, isAdmin };
}

export async function fetchPausedState() {
  const contract = getReadContract();
  return contract.paused();
}

export async function fetchRegistryEvents(lookbackBlocks = 9000) {
  const provider = getReadProvider();
  const iface = new ethers.Interface(VeriChainArtifact.abi);

  const latestBlock = await provider.getBlockNumber();
  const fromBlock = Math.max(0, latestBlock - lookbackBlocks);

  const rawLogs = await provider.getLogs({
    address: CONTRACT_ADDRESS,
    fromBlock,
    toBlock: latestBlock,
  });

  const issued = [];
  const revoked = [];
  const revokedSet = new Set();

  for (const log of rawLogs) {
    try {
      const parsed = iface.parseLog(log);
      if (!parsed) continue;

      if (parsed.name === "CertificateRevoked") {
        revokedSet.add(parsed.args.certId);
        revoked.push({
          type: "REVOKED",
          certId: parsed.args.certId,
          actor: parsed.args.revokedBy,
          reason: parsed.args.reason,
          timestamp: Number(parsed.args.revokedAt),
          txHash: log.transactionHash,
          blockNumber: log.blockNumber,
        });
      } else if (parsed.name === "CertificateIssued") {
        issued.push({
          type: "ISSUED",
          certId: parsed.args.certId,
          documentHash: parsed.args.documentHash,
          actor: parsed.args.issuer,
          recipientName: parsed.args.recipientName,
          courseName: parsed.args.courseName,
          timestamp: Number(parsed.args.issuedAt),
          txHash: log.transactionHash,
          blockNumber: log.blockNumber,
        });
      }
    } catch {
      // Abaikan log yang bukan berasal dari event VeriChain
    }
  }

  const enrichedIssued = issued.map((item) => ({
    ...item,
    isCurrentlyRevoked: revokedSet.has(item.certId),
  }));

  return [...enrichedIssued, ...revoked].sort(
    (a, b) => b.blockNumber - a.blockNumber || b.timestamp - a.timestamp,
  );
}

export async function issueCertificateTx({
  recipientName,
  courseName,
  documentHash,
  metadataURI,
  onSubmitted,
}) {
  const contract = await getWriteContract();
  const tx = await contract.issueCertificate(
    recipientName,
    courseName,
    documentHash,
    metadataURI,
  );
  onSubmitted?.(tx.hash);

  const receipt = await tx.wait();
  let certId = "";
  for (const log of receipt.logs) {
    try {
      const parsed = contract.interface.parseLog(log);
      if (parsed?.name === "CertificateIssued") {
        certId = parsed.args.certId;
      }
    } catch {
      // Abaikan log dari event lain
    }
  }
  return { txHash: tx.hash, certId };
}

export async function revokeCertificateTx({ certId, reason }) {
  const contract = await getWriteContract();
  const tx = await contract.revokeCertificate(certId, reason);
  await tx.wait();
  return { txHash: tx.hash };
}

export async function grantIssuerRoleTx(targetAddress) {
  if (!ethers.isAddress(targetAddress)) {
    throw new Error("Alamat Ethereum 0x... tidak valid.");
  }
  const contract = await getWriteContract();
  const role = await contract.ISSUER_ROLE();
  const tx = await contract.grantRole(role, targetAddress);
  await tx.wait();
  return { txHash: tx.hash };
}

export async function togglePauseTx(currentlyPaused) {
  const contract = await getWriteContract();
  const tx = currentlyPaused
    ? await contract.unpause()
    : await contract.pause();
  await tx.wait();
  return { txHash: tx.hash, nextPaused: !currentlyPaused };
}
