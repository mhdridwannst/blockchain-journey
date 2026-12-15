import { Monitor, Moon, ShieldCheck, Sun, Wallet } from "lucide-react";
import { shorten } from "../../utils/format";

export default function Topbar({
  activeTab,
  onTabChange,
  eventCount,
  themeMode,
  onThemeChange,
  account,
  isIssuer,
  isAdmin,
  onConnect,
}) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand">
          <div className="brand-mark">
            <ShieldCheck size={17} strokeWidth={2.3} />
          </div>
          <div className="brand-text">
            <span className="brand-name">VeriChain</span>
            <span className="env-tag">SEPOLIA</span>
          </div>
        </div>

        <nav className="nav-pills" aria-label="Main navigation">
          <button
            className={`nav-pill ${activeTab === "verify" ? "active" : ""}`}
            onClick={() => onTabChange("verify")}
          >
            Verify
          </button>
          <button
            className={`nav-pill ${activeTab === "activity" ? "active" : ""}`}
            onClick={() => onTabChange("activity")}
          >
            On-Chain Activity
            {eventCount > 0 && <span className="pill-count">{eventCount}</span>}
          </button>
          <button
            className={`nav-pill ${activeTab === "issue" ? "active" : ""}`}
            onClick={() => onTabChange("issue")}
          >
            Issuer Console
          </button>
        </nav>

        <div className="topbar-right">
          <div
            className="theme-switcher"
            role="group"
            aria-label="Theme selection"
          >
            <button
              type="button"
              title="Light theme"
              className={themeMode === "light" ? "active" : ""}
              onClick={() => onThemeChange("light")}
            >
              <Sun size={14} />
            </button>
            <button
              type="button"
              title="System theme"
              className={themeMode === "system" ? "active" : ""}
              onClick={() => onThemeChange("system")}
            >
              <Monitor size={14} />
            </button>
            <button
              type="button"
              title="Dark theme"
              className={themeMode === "dark" ? "active" : ""}
              onClick={() => onThemeChange("dark")}
            >
              <Moon size={14} />
            </button>
          </div>

          {account ? (
            <div className="wallet-chip" title={account}>
              <span className={`role-dot ${isIssuer ? "issuer" : "viewer"}`} />
              <span className="wallet-role">
                {isAdmin ? "Admin" : isIssuer ? "Issuer" : "Viewer"}
              </span>
              <span className="wallet-divider" />
              <span className="mono">{shorten(account)}</span>
            </div>
          ) : (
            <button className="btn btn-primary btn-sm" onClick={onConnect}>
              <Wallet size={14} />
              Connect Wallet
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
