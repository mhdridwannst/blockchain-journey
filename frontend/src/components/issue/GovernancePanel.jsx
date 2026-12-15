import { useState } from "react";
import { PauseCircle, PlayCircle, UserPlus } from "lucide-react";
import { grantIssuerRoleTx, togglePauseTx } from "../../services/contract";

export default function GovernancePanel({
  isPaused,
  onPauseChanged,
  showToast,
}) {
  const [newIssuer, setNewIssuer] = useState("");
  const [loading, setLoading] = useState(false);

  const handleGrant = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await grantIssuerRoleTx(newIssuer.trim());
      setNewIssuer("");
      showToast("ISSUER_ROLE berhasil diberikan", "success");
    } catch (err) {
      showToast(err.reason || err.shortMessage || err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePause = async () => {
    setLoading(true);
    try {
      const { nextPaused } = await togglePauseTx(isPaused);
      onPauseChanged(nextPaused);
      showToast(
        nextPaused
          ? "Kontrak di-pause (Darurat)"
          : "Kontrak diaktifkan kembali (Unpaused)",
        "success",
      );
    } catch (err) {
      showToast(
        err.reason || err.shortMessage || "Gagal mengubah status pause",
        "error",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="panel governance-panel">
      <div className="panel-header">
        <div>
          <div className="admin-tag">DEFAULT_ADMIN_ROLE</div>
          <h2>Protocol Governance</h2>
          <p className="muted-sm">
            Kontrol keamanan OpenZeppelin AccessControl & Emergency Circuit
            Breaker.
          </p>
        </div>
      </div>

      <form onSubmit={handleGrant} className="form-stack">
        <div className="field">
          <label htmlFor="newIssuer">
            Tambah Alamat Penerbit (Grant ISSUER_ROLE)
          </label>
          <div className="inline-input-row">
            <input
              id="newIssuer"
              type="text"
              className="input mono"
              placeholder="0x..."
              value={newIssuer}
              onChange={(e) => setNewIssuer(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-outline btn-sm"
              disabled={loading || !newIssuer.trim()}
            >
              <UserPlus size={14} />
              Grant
            </button>
          </div>
        </div>
      </form>

      <div className="gov-divider" />

      <div className="pause-row">
        <div>
          <strong>Emergency Circuit Breaker</strong>
          <p className="muted-xs">
            {isPaused
              ? "Penerbitan & pencabutan saat ini dihentikan sementara."
              : "Hentikan seluruh transaksi penerbitan jika kunci staf bocor."}
          </p>
        </div>
        <button
          type="button"
          className={`btn btn-sm ${isPaused ? "btn-primary" : "btn-danger-outline"}`}
          onClick={handleTogglePause}
          disabled={loading}
        >
          {isPaused ? (
            <>
              <PlayCircle size={15} /> Unpause
            </>
          ) : (
            <>
              <PauseCircle size={15} /> Pause
            </>
          )}
        </button>
      </div>
    </div>
  );
}
