import { useCallback, useEffect, useState } from "react";
import { FileText, Fingerprint, Hash, Loader2 } from "lucide-react";
import { verifyByIdApi, verifyFileApi } from "../../services/api";
import { computeFileSha256 } from "../../utils/crypto";
import CopyButton from "../common/CopyButton";
import FileDropzone from "../common/FileDropzone";
import ProofCard from "./ProofCard";

export default function VerifyView({ inspectRequest, onShare, showToast }) {
  const [mode, setMode] = useState("file");
  const [file, setFile] = useState(null);
  const [localHash, setLocalHash] = useState("");
  const [certId, setCertId] = useState("");
  const [result, setResult] = useState(null);
  const [latencyMs, setLatencyMs] = useState(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);

  const runVerifyById = useCallback(async (rawId) => {
    const cleanId = rawId.trim();
    if (!cleanId) return;

    setLoading(true);
    setStep(2);
    setResult(null);
    const start = performance.now();

    try {
      const data = await verifyByIdApi(cleanId);
      setLatencyMs(Math.round(performance.now() - start));
      setStep(3);
      setResult(data);
    } catch (err) {
      setResult({ error: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (inspectRequest?.certId) {
      setMode("id");
      setCertId(inspectRequest.certId);
      runVerifyById(inspectRequest.certId);
    }
  }, [inspectRequest, runVerifyById]);

  const handleSelectFile = async (picked) => {
    setFile(picked);
    setResult(null);
    setStep(1);
    const digest = await computeFileSha256(picked);
    setLocalHash(digest);
  };

  const handleVerifyFile = async (e) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    setStep(2);
    setResult(null);
    const start = performance.now();

    try {
      const data = await verifyFileApi(file);
      setLatencyMs(Math.round(performance.now() - start));
      setStep(3);
      setResult(data);
    } catch (err) {
      setResult({
        error: "Tidak dapat terhubung ke FastAPI backend: " + err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="workspace-grid">
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2>Verification Input</h2>
            <p className="muted-sm">
              Verifikasi melalui file asli atau 32-byte Certificate ID.
            </p>
          </div>
          <div className="segmented">
            <button
              type="button"
              className={mode === "file" ? "active" : ""}
              onClick={() => {
                setMode("file");
                setResult(null);
                setStep(file ? 1 : 0);
              }}
            >
              <FileText size={14} />
              Document File
            </button>
            <button
              type="button"
              className={mode === "id" ? "active" : ""}
              onClick={() => {
                setMode("id");
                setResult(null);
                setStep(0);
              }}
            >
              <Hash size={14} />
              Certificate ID
            </button>
          </div>
        </div>

        {mode === "file" ? (
          <form onSubmit={handleVerifyFile} className="form-stack">
            <FileDropzone
              file={file}
              onSelect={handleSelectFile}
              onClear={() => {
                setFile(null);
                setLocalHash("");
                setResult(null);
                setStep(0);
              }}
              subtitle="Zero-storage verification: file tidak disimpan, hanya sidik jari SHA-256 yang dicocokkan."
            />

            {localHash && (
              <div className="hash-chip">
                <div className="kv-copy">
                  <span className="kv-label">Client-Side SHA-256 Preview</span>
                  <CopyButton
                    text={localHash}
                    onCopied={() =>
                      showToast("Hash SHA-256 disalin", "success")
                    }
                  />
                </div>
                <code className="mono">{localHash}</code>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={loading || !file}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="spin" />
                  Memverifikasi ke Ethereum Sepolia...
                </>
              ) : (
                <>
                  <Fingerprint size={16} />
                  Verify Authenticity
                </>
              )}
            </button>
          </form>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runVerifyById(certId);
            }}
            className="form-stack"
          >
            <div className="field">
              <label htmlFor="certId">Certificate ID (bytes32 Hex)</label>
              <input
                id="certId"
                type="text"
                className="input mono"
                placeholder="0x5e8208c2c23b0f32..."
                value={certId}
                onChange={(e) => setCertId(e.target.value)}
                required
              />
              <span className="field-hint">
                Masukkan ID 66-karakter atau klik Inspect pada tab On-Chain
                Activity.
              </span>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={loading || !certId.trim()}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="spin" />
                  Mencari di Smart Contract...
                </>
              ) : (
                "Lookup On-Chain Record"
              )}
            </button>
          </form>
        )}

        <div className="stepper">
          <div className={`step ${step >= 1 ? "done" : ""}`}>
            <span className="step-num">1</span>
            <span>SHA-256 Digest</span>
          </div>
          <div className="step-line" />
          <div
            className={`step ${step >= 2 ? (loading ? "active" : "done") : ""}`}
          >
            <span className="step-num">2</span>
            <span>FastAPI Gateway</span>
          </div>
          <div className="step-line" />
          <div className={`step ${step >= 3 ? "done" : ""}`}>
            <span className="step-num">3</span>
            <span>Sepolia State</span>
          </div>
        </div>
      </div>

      <ProofCard
        result={result}
        latencyMs={latencyMs}
        onShare={onShare}
        showToast={showToast}
      />
    </div>
  );
}
