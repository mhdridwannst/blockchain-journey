import { useState } from "react";
import { AlertTriangle, Download, Layers, Loader2 } from "lucide-react";
import { batchIssueCertificatesTx } from "../../services/contract";
import { downloadSampleBatchCsv, parseBatchCsv } from "../../utils/csv";
import { shorten } from "../../utils/format";
import FileDropzone from "../common/FileDropzone";

export default function BatchIssueForm({
  isPaused,
  onTxStatus,
  onSuccess,
  showToast,
}) {
  const [csvFile, setCsvFile] = useState(null);
  const [rows, setRows] = useState([]);
  const [parseErrors, setParseErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const handleSelectCsv = async (picked) => {
    setCsvFile(picked);
    const text = await picked.text();
    const { rows: parsedRows, errors } = parseBatchCsv(text);
    setRows(parsedRows);
    setParseErrors(errors);
  };

  const handleClear = () => {
    setCsvFile(null);
    setRows([]);
    setParseErrors([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rows.length === 0 || parseErrors.length > 0) return;

    setSubmitting(true);
    onTxStatus({
      type: "pending",
      title: `Menunggu tanda tangan Batch (${rows.length} sertifikat)`,
      message:
        "Konfirmasi transaksi batchIssueCertificates pada popup MetaMask.",
    });

    try {
      const { txHash, certIds } = await batchIssueCertificatesTx({
        rows,
        onSubmitted: (hash) =>
          onTxStatus({
            type: "pending",
            title: "Menunggu konfirmasi blok Sepolia",
            message: `Mencatat ${rows.length} sertifikat dalam 1 transaksi batch...`,
            txHash: hash,
          }),
      });

      onTxStatus({
        type: "success",
        title: `${certIds.length || rows.length} Sertifikat Tercatat On-Chain`,
        message:
          "Seluruh hash dokumen dalam batch berhasil disimpan secara immutable.",
        txHash,
        certId: certIds[0] || "",
        batchCount: certIds.length || rows.length,
      });

      handleClear();
      showToast(
        `Batch ${rows.length} sertifikat berhasil diterbitkan`,
        "success",
      );
      onSuccess();
    } catch (err) {
      onTxStatus({
        type: "error",
        title: "Transaksi Batch Gagal",
        message:
          err.reason ||
          err.shortMessage ||
          err.message ||
          "Eksekusi dibatalkan.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form-stack">
      <div className="batch-toolbar">
        <span className="muted-xs">
          Format kolom:{" "}
          <code>recipient_name, course_name, document_hash, metadata_uri</code>
        </span>
        <button
          type="button"
          className="btn btn-outline btn-xs"
          onClick={downloadSampleBatchCsv}
        >
          <Download size={13} />
          Template CSV
        </button>
      </div>

      <FileDropzone
        compact
        file={csvFile}
        onSelect={handleSelectCsv}
        onClear={handleClear}
        title="Seret file .csv daftar sertifikat ke sini atau"
      />

      {parseErrors.length > 0 && (
        <div className="batch-errors">
          <div className="batch-errors-title">
            <AlertTriangle size={14} />
            <span>Ditemukan {parseErrors.length} kesalahan validasi CSV:</span>
          </div>
          <ul>
            {parseErrors.slice(0, 5).map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {rows.length > 0 && (
        <div className="batch-preview">
          <div className="batch-preview-head">
            <span className="kv-label">
              Siap Diterbitkan ({rows.length} baris valid)
            </span>
          </div>
          <div className="batch-preview-list">
            {rows.slice(0, 5).map((r, idx) => (
              <div key={idx} className="batch-preview-row">
                <div>
                  <strong>{r.recipientName}</strong>
                  <span className="muted-xs"> — {r.courseName}</span>
                </div>
                <code className="mono">{shorten(r.documentHash, 8, 6)}</code>
              </div>
            ))}
            {rows.length > 5 && (
              <div className="batch-preview-more muted-xs">
                +{rows.length - 5} baris lainnya dalam batch ini
              </div>
            )}
          </div>
        </div>
      )}

      <button
        type="submit"
        className="btn btn-primary btn-full"
        disabled={
          submitting || rows.length === 0 || parseErrors.length > 0 || isPaused
        }
      >
        {submitting ? (
          <>
            <Loader2 size={16} className="spin" />
            Memproses Batch ke Sepolia...
          </>
        ) : isPaused ? (
          "Kontrak Sedang Di-Pause"
        ) : (
          <>
            <Layers size={15} />
            Sign & Issue{" "}
            {rows.length > 0 ? `${rows.length} Certificates` : "Batch"}
          </>
        )}
      </button>
    </form>
  );
}
