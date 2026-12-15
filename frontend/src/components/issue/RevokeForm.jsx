import { useState } from "react";
import { Ban, Loader2 } from "lucide-react";
import { revokeCertificateTx } from "../../services/contract";

export default function RevokeForm({
  disabled,
  onTxStatus,
  onSuccess,
  showToast,
}) {
  const [certId, setCertId] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!certId.trim()) return;

    setSubmitting(true);
    onTxStatus({
      type: "pending",
      title: "Menunggu konfirmasi pencabutan",
      message: "Konfirmasi transaksi revokeCertificate di MetaMask.",
    });

    try {
      const { txHash } = await revokeCertificateTx({
        certId: certId.trim(),
        reason: reason.trim() || "Revoked by authorized issuer",
      });

      onTxStatus({
        type: "success",
        title: "Sertifikat Berhasil Dicabut",
        message: "Status dokumen kini tercatat sebagai REVOKED di blockchain.",
        txHash,
      });

      setCertId("");
      setReason("");
      showToast("Sertifikat berhasil dicabut", "success");
      onSuccess();
    } catch (err) {
      onTxStatus({
        type: "error",
        title: "Pencabutan Gagal",
        message:
          err.reason ||
          err.shortMessage ||
          err.message ||
          "Gagal mengeksekusi transaksi.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <h2>Revoke Credential</h2>
          <p className="muted-sm">
            Cabut keabsahan sertifikat secara permanen dengan audit trail
            on-chain.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="form-stack">
        <div className="field">
          <label htmlFor="revokeId">Certificate ID</label>
          <input
            id="revokeId"
            type="text"
            className="input mono"
            placeholder="0x..."
            value={certId}
            onChange={(e) => setCertId(e.target.value)}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="revokeReason">Alasan Pencabutan</label>
          <input
            id="revokeReason"
            type="text"
            className="input"
            placeholder="Contoh: Revisi data penerima"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
          />
        </div>

        <button
          type="submit"
          className="btn btn-danger-outline btn-full"
          disabled={disabled || submitting}
        >
          {submitting ? (
            <>
              <Loader2 size={15} className="spin" />
              Memproses Pencabutan...
            </>
          ) : (
            <>
              <Ban size={15} />
              Revoke Certificate
            </>
          )}
        </button>
      </form>
    </div>
  );
}
