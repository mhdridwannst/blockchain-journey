import { ArrowUpRight } from "lucide-react";
import { CONTRACT_ADDRESS, ETHERSCAN_BASE_URL } from "../../config/env";
import { shorten } from "../../utils/format";
import CopyButton from "../common/CopyButton";

export default function TelemetryBar({ netStatus, isPaused, showToast }) {
  return (
    <div className="telemetry-bar">
      <div className="telemetry-item">
        <span className="telemetry-label">Network & Block Height</span>
        <span className="telemetry-value tabular">
          <span
            className={`status-dot ${netStatus?.connected ? "online" : "offline"}`}
          />
          {netStatus?.connected
            ? `Sepolia #${netStatus.latest_block?.toLocaleString()}`
            : "FastAPI Offline"}
        </span>
      </div>

      <div className="telemetry-item">
        <span className="telemetry-label">Total On-Chain Records</span>
        <span className="telemetry-value mono tabular">
          {netStatus?.connected
            ? `${netStatus.total_certificates} Certificates`
            : "—"}
        </span>
      </div>

      <div className="telemetry-item">
        <span className="telemetry-label">Protocol State</span>
        <span className="telemetry-value">
          {isPaused ? (
            <span className="state-paused">Paused (Emergency)</span>
          ) : (
            <span className="state-active">Operational</span>
          )}
        </span>
      </div>

      <div className="telemetry-item">
        <span className="telemetry-label">Verified Smart Contract</span>
        <div className="contract-inline">
          <span className="mono">{shorten(CONTRACT_ADDRESS, 7, 5)}</span>
          <CopyButton
            text={CONTRACT_ADDRESS}
            title="Copy contract address"
            onCopied={() => showToast("Alamat kontrak disalin", "success")}
          />
          <a
            className="icon-btn"
            title="Inspect verified source on Etherscan"
            href={`${ETHERSCAN_BASE_URL}/address/${CONTRACT_ADDRESS}#code`}
            target="_blank"
            rel="noreferrer"
          >
            <ArrowUpRight size={14} />
          </a>
        </div>
      </div>
    </div>
  );
}
