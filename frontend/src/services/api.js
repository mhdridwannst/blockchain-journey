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
