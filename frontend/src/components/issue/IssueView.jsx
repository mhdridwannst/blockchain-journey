import { useState } from "react";
import {
  ArrowUpRight,
  Ban,
  CheckCircle2,
  FilePlus2,
  Layers,
  Link2,
  Loader2,
  Wallet,
  XCircle,
} from "lucide-react";
import { ETHERSCAN_BASE_URL } from "../../config/env";
import { shorten } from "../../utils/format";
import CopyButton from "../common/CopyButton";
import BatchIssueForm from "./BatchIssueForm";
import GovernancePanel from "./GovernancePanel";
import IssueForm from "./IssueForm";
import RevokeForm from "./RevokeForm";

export default function IssueView({
  account,
  isIssuer,
  isAdmin,
  isPaused,
  onConnect,
  onRefreshAll,
  onRefreshEvents,
  onPauseChanged,
  onShare,
  showToast,
}) {
  const [issueMode, setIssueMode] = useState("single"); // "single" | "batch"
  const [txStatus, setTxStatus] = useState(null);

  return (
    <div className="workspace-grid">
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2>Issue New Credential</h2>
            <p className="muted-sm">
              {issueMode === "single"
                ? "SHA-256 dihitung lokal di browser; transaksi ditandatangani langsung via MetaMask."
                : "Terbitkan banyak sertifikat sekaligus dalam 1 transaksi batch untuk menghemat gas."}
            </p>
          </div>

          {account && isIssuer && (
            <div className="segmented">
              <button
                type="button"
                className={issueMode === "single" ? "active" : ""}
                onClick={() => setIssueMode("single")}
              >
                <FilePlus2 size={14} />
                Single
              </button>
              <button
                type="button"
                className={issueMode === "batch" ? "active" : ""}
                onClick={() => setIssueMode("batch")}
              >
                <Layers size={14} />
                Batch CSV
              </button>
            </div>
          )}
        </div>

        {!account ? (
          <div className="empty-state">
            <div className="empty-icon">
              <Wallet size={24} strokeWidth={1.6} />
            </div>
            <h3>Hubungkan Dompet Institusi</h3>
            <p>
              Hanya dompet Ethereum dengan <code>ISSUER_ROLE</code> yang dapat
              menerbitkan atau mencabut sertifikat pada kontrak VeriChain.
            </p>
            <button className="btn btn-primary btn-sm" onClick={onConnect}>
              Connect MetaMask
            </button>
          </div>
        ) : !isIssuer ? (
          <div className="proof-box proof-invalid">
            <div className="proof-badge invalid">
              <Ban size={14} />
              Unauthorized Account
            </div>
            <h3>Tidak Memiliki ISSUER_ROLE</h3>
            <p className="proof-message">
              Dompet <code className="mono">{shorten(account, 8, 6)}</code>{" "}
              tidak terdaftar sebagai penerbit resmi pada smart contract ini.
            </p>
          </div>
        ) : issueMode === "single" ? (
          <IssueForm
            isPaused={isPaused}
            onTxStatus={setTxStatus}
            onSuccess={onRefreshAll}
            showToast={showToast}
          />
        ) : (
          <BatchIssueForm
            isPaused={isPaused}
            onTxStatus={setTxStatus}
            onSuccess={onRefreshAll}
            showToast={showToast}
          />
        )}
      </div>

      <div className="right-stack">
        {txStatus && (
          <div className={`panel tx-panel tx-${txStatus.type}`}>
            <div className="tx-header">
              {txStatus.type === "pending" && (
                <Loader2 size={17} className="spin" />
              )}
              {txStatus.type === "success" && <CheckCircle2 size={17} />}
              {txStatus.type === "error" && <XCircle size={17} />}
              <strong>{txStatus.title}</strong>
            </div>
            <p className="muted-sm">{txStatus.message}</p>

            {txStatus.certId && (
              <div className="hash-chip">
                <div className="kv-copy">
                  <span className="kv-label">
                    {txStatus.batchCount > 1
                      ? `First Certificate ID (1 of ${txStatus.batchCount})`
                      : "Generated Certificate ID"}
                  </span>
                  <div className="row-actions">
                    <CopyButton
                      text={txStatus.certId}
                      title="Copy Certificate ID"
                      onCopied={() =>
                        showToast("Certificate ID disalin", "success")
                      }
                    />
                    <button
                      type="button"
                      className="icon-btn"
                      title="Copy shareable verification link"
                      onClick={() => onShare(txStatus.certId)}
                    >
                      <Link2 size={13} />
                    </button>
                  </div>
                </div>
                <code className="mono">{txStatus.certId}</code>
              </div>
            )}

            {txStatus.txHash && (
              <a
                className="etherscan-link"
                href={`${ETHERSCAN_BASE_URL}/tx/${txStatus.txHash}`}
                target="_blank"
                rel="noreferrer"
              >
                View Transaction on Sepolia Etherscan
                <ArrowUpRight size={14} />
              </a>
            )}
          </div>
        )}

        <RevokeForm
          disabled={!account || !isIssuer || isPaused}
          onTxStatus={setTxStatus}
          onSuccess={onRefreshEvents}
          showToast={showToast}
        />

        {isAdmin && (
          <GovernancePanel
            isPaused={isPaused}
            onPauseChanged={onPauseChanged}
            showToast={showToast}
          />
        )}
      </div>
    </div>
  );
}
