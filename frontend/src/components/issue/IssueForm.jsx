import { useState } from "react";
import { Loader2 } from "lucide-react";
import { issueCertificateTx } from "../../services/contract";
import { computeFileSha256 } from "../../utils/crypto";
import FileDropzone from "../common/FileDropzone";

export default function IssueForm({
  isPaused,
  onTxStatus,
  onSuccess,
  showToast,
}) {
  const [recipientName, setRecipientName] = useState("");
  const [courseName, setCourseName] = useState("");
  const [metadataURI, setMetadataURI] = useState("");
  const [file, setFile] = useState(null);
  const [docHash, setDocHash] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSelectFile = async (picked) => {
    setFile(picked);
    const hash = await computeFileSha256(picked);
    setDocHash(hash);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!docHash) return;

    setSubmitting(true);
    onTxStatus({
      type: "pending",
      title: "Menunggu tanda tangan MetaMask",
      message:
        "Konfirmasi transaksi penerbitan sertifikat pada popup MetaMask.",
    });

    try {
      const { txHash, certId } = await issueCertificateTx({
        recipientName: recipientName.trim(),
        courseName: courseName.trim(),
        documentHash: docHash,
        metadataURI: metadataURI.trim(),
        onSubmitted: (hash) =>
          onTxStatus({
            type: "pending",
            title: "Menunggu konfirmasi blok Sepolia",
            message:
              "Transaksi telah disiarkan ke jaringan Ethereum Sepolia...",
            txHash: hash,
          }),
      });

      onTxStatus({
        type: "success",
        title: "Sertifikat Tercatat Permanen On-Chain",
        message:
          "Sidik jari SHA-256 kini tersimpan secara immutable di smart contract VeriChain.",
        txHash,
        certId,
      });

      setRecipientName("");
      setCourseName("");
      setMetadataURI("");
      setFile(null);
      setDocHash("");
      showToast("Sertifikat berhasil diterbitkan ke Sepolia", "success");
      onSuccess();
    } catch (err) {
      onTxStatus({
        type: "error",
        title: "Transaksi Gagal",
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
      <div className="field">
        <label htmlFor="recipient">Nama Penerima</label>
        <input
          id="recipient"
          type="text"
          className="input"
          placeholder="Contoh: Mhd. Ridwan"
          value={recipientName}
          onChange={(e) => setRecipientName(e.target.value)}
          required
        />
      </div>

      <div className="field">
        <label htmlFor="course">Program Studi / Nama Sertifikasi</label>
        <input
          id="course"
          type="text"
          className="input"
          placeholder="Contoh: Sarjana Teknik Telekomunikasi"
          value={courseName}
          onChange={(e) => setCourseName(e.target.value)}
          required
        />
      </div>

      <div className="field">
        <label>Dokumen Asli (PDF / Gambar)</label>
        <FileDropzone
          compact
          file={file}
          onSelect={handleSelectFile}
          onClear={() => {
            setFile(null);
            setDocHash("");
          }}
          title="Seret dokumen asli ke sini atau"
        />
      </div>

      {docHash && (
        <div className="hash-chip">
          <span className="kv-label">Computed SHA-256 Digest</span>
          <code className="mono">{docHash}</code>
        </div>
      )}

      <div className="field">
        <label htmlFor="metadata">Metadata URI (Opsional / IPFS)</label>
        <input
          id="metadata"
          type="text"
          className="input mono"
          placeholder="ipfs://Qm... (boleh dikosongkan)"
          value={metadataURI}
          onChange={(e) => setMetadataURI(e.target.value)}
        />
      </div>

      <button
        type="submit"
        className="btn btn-primary btn-full"
        disabled={submitting || !docHash || isPaused}
      >
        {submitting ? (
          <>
            <Loader2 size={16} className="spin" />
            Menunggu Konfirmasi Blok...
          </>
        ) : isPaused ? (
          "Kontrak Sedang Di-Pause"
        ) : (
          "Sign & Issue to Sepolia"
        )}
      </button>
    </form>
  );
}
