import { API_BASE_URL } from "../config/env";

export async function fetchHealth() {
  const res = await fetch(`${API_BASE_URL}/api/v1/health`);
  if (!res.ok) throw new Error("FastAPI health check gagal.");
  return res.json();
}

export async function verifyFileApi(file) {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE_URL}/api/v1/verify/file`, {
    method: "POST",
    body: formData,
  });
  return res.json();
}

export async function verifyByIdApi(certId) {
  const res = await fetch(
    `${API_BASE_URL}/api/v1/verify/id/${encodeURIComponent(certId)}`,
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || "Format Certificate ID tidak valid.");
  }
  return data;
}

export async function fetchEventsApi(force = false) {
  const url = `${API_BASE_URL}/api/v1/events${force ? "?force=true" : ""}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Gagal mengambil event log dari backend.");
  const data = await res.json();

  // Mapping snake_case (FastAPI) -> camelCase (React UI)
  return (data.events || []).map((ev) => ({
    type: ev.type,
    certId: ev.cert_id,
    documentHash: ev.document_hash,
    actor: ev.actor,
    recipientName: ev.recipient_name,
    courseName: ev.course_name,
    reason: ev.reason,
    timestamp: ev.timestamp,
    txHash: ev.tx_hash,
    blockNumber: ev.block_number,
    isCurrentlyRevoked: Boolean(ev.is_currently_revoked),
  }));
}
