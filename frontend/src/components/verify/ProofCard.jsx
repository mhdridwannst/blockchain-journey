import {
  AlertTriangle,
  ArrowUpRight,
  Ban,
  CheckCircle2,
  Download,
  Link2,
  Printer,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { CONTRACT_ADDRESS } from "../../config/env";
import { downloadJsonProof, formatUtcShort, shorten } from "../../utils/format";
import CopyButton from "../common/CopyButton";

export default function ProofCard({ result, latencyMs, onShare, showToast }) {
  const verifyUrl =
    result?.cert_id && typeof window !== "undefined"
      ? `${window.location.origin}${window.location.pathname}?certId=${result.cert_id}`
      : "";

  return (
    <div className="panel receipt-panel">
      <div className="panel-header">
        <div>
          <h2>On-Chain Verification Proof</h2>
          {latencyMs !== null && result && !result.error && (
            <p className="muted-sm mono">
              Verified in {latencyMs} ms via Sepolia RPC
            </p>
          )}
        </div>
      </div>

      {!result ? (
        <div className="empty-state">
          <div className="empty-icon">
            <ShieldCheck size={26} strokeWidth={1.6} />
          </div>
          <h3>Siap Memverifikasi</h3>
          <p>
            Unggah dokumen asli atau masukkan Certificate ID di sisi kiri untuk
            menghasilkan bukti keabsahan kriptografi langsung dari Ethereum
            Sepolia.
          </p>
        </div>
      ) : result.error ? (
        <div className="proof-box proof-error">
          <div className="proof-badge invalid">
            <AlertTriangle size={14} />
            Verification Error
          </div>
          <p className="proof-message">{result.error}</p>
        </div>
      ) : !result.exists ? (
        <div className="proof-box proof-invalid">
          <div className="proof-badge invalid">
            <XCircle size={14} />
            Unregistered or Tampered
          </div>
          <h3>Dokumen Tidak Terdaftar</h3>
          <p className="proof-message">{result.message}</p>
          {result.document_hash && (
            <div className="kv-list">
              <div className="kv-row">
                <span className="kv-label">Computed SHA-256</span>
                <span className="kv-val mono">{result.document_hash}</span>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div
          className={`proof-box printable-proof ${
            result.is_valid ? "proof-valid" : "proof-revoked"
          }`}
        >
          <div className="proof-top-row">
            <div
              className={`proof-badge ${result.is_valid ? "valid" : "invalid"}`}
            >
              {result.is_valid ? <CheckCircle2 size={14} /> : <Ban size={14} />}
              {result.is_valid ? "Authentic & Active" : "Revoked Credential"}
            </div>
            <span className="mono proof-chain-tag">EVM #11155111</span>
          </div>

          <div className="proof-identity-row">
            <div className="proof-identity-meta">
              <h3>{result.recipient_name}</h3>
              <p className="proof-course">{result.course_name}</p>
            </div>

            {verifyUrl && (
              <div
                className="qr-box"
                title="Scan untuk memverifikasi sertifikat"
              >
                <QRCodeSVG
                  value={verifyUrl}
                  size={74}
                  level="M"
                  bgColor="#ffffff"
                  fgColor="#09090b"
                />
              </div>
            )}
          </div>

          <div className="kv-list">
            <div className="kv-row">
              <span className="kv-label">Issued Timestamp</span>
              <span className="kv-val mono">
                {formatUtcShort(result.issued_at_utc)}
              </span>
            </div>
            <div className="kv-row">
              <span className="kv-label">Authorized Issuer</span>
              <span className="kv-val mono">{result.issuer}</span>
            </div>
            <div className="kv-row">
              <span className="kv-label">Certificate ID</span>
              <div className="kv-copy">
                <span className="kv-val mono">
                  {shorten(result.cert_id, 16, 12)}
                </span>
                <CopyButton
                  text={result.cert_id}
                  onCopied={() =>
                    showToast("Certificate ID disalin", "success")
                  }
                />
              </div>
            </div>
            <div className="kv-row">
              <span className="kv-label">Document SHA-256</span>
              <div className="kv-copy">
                <span className="kv-val mono">
                  {shorten(result.document_hash, 16, 12)}
                </span>
                <CopyButton
                  text={result.document_hash}
                  onCopied={() => showToast("Hash dokumen disalin", "success")}
                />
              </div>
            </div>
          </div>

          <div className="proof-actions no-print">
            <button
              type="button"
              className="btn btn-outline btn-xs"
              onClick={() => onShare(result.cert_id)}
            >
              <Link2 size={13} />
              Share Link
            </button>
            <button
              type="button"
              className="btn btn-outline btn-xs"
              onClick={() => {
                downloadJsonProof(result, CONTRACT_ADDRESS);
                showToast("Cryptographic proof JSON diunduh", "success");
              }}
            >
              <Download size={13} />
              JSON Proof
            </button>
            <button
              type="button"
              className="btn btn-outline btn-xs"
              onClick={() => window.print()}
            >
              <Printer size={13} />
              Print Receipt
            </button>
          </div>

          <a
            className="etherscan-link no-print"
            href={result.etherscan_contract}
            target="_blank"
            rel="noreferrer"
          >
            Inspect Smart Contract on Sepolia Etherscan
            <ArrowUpRight size={14} />
          </a>
        </div>
      )}
    </div>
  );
}
