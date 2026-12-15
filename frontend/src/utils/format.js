export function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const kb = bytes / 1024;
  return kb < 1024 ? `${kb.toFixed(1)} KB` : `${(kb / 1024).toFixed(2)} MB`;
}

export function shorten(str, start = 6, end = 4) {
  if (!str) return "";
  if (str.length <= start + end + 3) return str;
  return `${str.slice(0, start)}...${str.slice(-end)}`;
}

export function formatUtcShort(isoOrUnix) {
  if (!isoOrUnix) return "—";
  const date =
    typeof isoOrUnix === "number"
      ? new Date(isoOrUnix * 1000)
      : new Date(isoOrUnix);
  return (
    date.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
      hour12: false,
    }) + " UTC"
  );
}

export function downloadJsonProof(result, contractAddress) {
  const payload = {
    protocol: "VeriChain",
    network: "Ethereum Sepolia Testnet (Chain ID: 11155111)",
    contract_address: contractAddress,
    verified_at_utc: new Date().toISOString(),
    verification_result: result,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `verichain-proof-${result.cert_id?.slice(0, 10) || "record"}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}
