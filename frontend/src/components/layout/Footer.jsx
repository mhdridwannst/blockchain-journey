import {
  API_BASE_URL,
  CONTRACT_ADDRESS,
  ETHERSCAN_BASE_URL,
} from "../../config/env";

export default function Footer() {
  return (
    <footer className="footer no-print">
      <div className="footer-inner">
        <span className="mono">
          VeriChain Protocol · Solidity 0.8.28 · OpenZeppelin RBAC · FastAPI ·
          React
        </span>
        <div className="footer-links">
          <a
            href={`${ETHERSCAN_BASE_URL}/address/${CONTRACT_ADDRESS}#code`}
            target="_blank"
            rel="noreferrer"
          >
            Verified Contract ↗
          </a>
          <a href={`${API_BASE_URL}/docs`} target="_blank" rel="noreferrer">
            API Docs (Swagger) ↗
          </a>
        </div>
      </div>
    </footer>
  );
}
