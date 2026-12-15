import { useEffect, useState } from "react";
import { AlertTriangle, ShieldAlert, X } from "lucide-react";
import ActivityView from "./components/activity/ActivityView";
import Toast from "./components/common/Toast";
import IssueView from "./components/issue/IssueView";
import Footer from "./components/layout/Footer";
import TelemetryBar from "./components/layout/TelemetryBar";
import Topbar from "./components/layout/Topbar";
import VerifyView from "./components/verify/VerifyView";
import { useProtocol } from "./hooks/useProtocol";
import { useTheme } from "./hooks/useTheme";
import { useToast } from "./hooks/useToast";
import { useWallet } from "./hooks/useWallet";

const TAB_COPY = {
  verify: {
    eyebrow: "01 / PUBLIC VERIFICATION GATEWAY",
    title: "Cryptographic Document Verification",
    desc: "Cocokkan sidik jari SHA-256 dokumen asli secara langsung terhadap state smart contract VeriChain di Ethereum Sepolia tanpa menyimpan file Anda.",
  },
  activity: {
    eyebrow: "02 / IMMUTABLE LEDGER FEED",
    title: "Live On-Chain Registry Explorer",
    desc: "Audit trail transparan seluruh peristiwa penerbitan dan pencabutan sertifikat yang dipancarkan langsung oleh smart contract di Sepolia.",
  },
  issue: {
    eyebrow: "03 / NON-CUSTODIAL ISSUER CONSOLE",
    title: "Credential Issuance & Governance",
    desc: "Terbitkan hash dokumen baru, cabut kredensial, dan kelola hak akses institusi secara non-custodial menggunakan tanda tangan MetaMask.",
  },
};

export default function App() {
  const [activeTab, setActiveTab] = useState("verify");
  const [inspectRequest, setInspectRequest] = useState(null);

  const { themeMode, setThemeMode } = useTheme();
  const { toast, showToast } = useToast();
  const {
    account,
    isIssuer,
    isAdmin,
    walletError,
    clearWalletError,
    connectWallet,
  } = useWallet(showToast);
  const {
    netStatus,
    isPaused,
    setIsPaused,
    events,
    eventsLoading,
    eventsError,
    refreshAll,
    refreshEvents,
  } = useProtocol();

  useEffect(() => {
    const urlCertId = new URLSearchParams(window.location.search).get("certId");
    if (urlCertId) {
      setActiveTab("verify");
      setInspectRequest({ certId: urlCertId, seq: Date.now() });
    }
  }, []);

  const handleShareLink = (certId) => {
    const url = `${window.location.origin}${window.location.pathname}?certId=${certId}`;
    navigator.clipboard.writeText(url);
    showToast("Link verifikasi publik berhasil disalin", "success");
  };

  const handleInspectFromActivity = (certId) => {
    setActiveTab("verify");
    setInspectRequest({ certId, seq: Date.now() });
  };

  const headerMeta = TAB_COPY[activeTab];

  return (
    <div className="app-shell">
      <div className="hero-grid-bg" aria-hidden="true" />

      <Topbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        eventCount={events.length}
        themeMode={themeMode}
        onThemeChange={setThemeMode}
        account={account}
        isIssuer={isIssuer}
        isAdmin={isAdmin}
        onConnect={connectWallet}
      />

      <main className="main-container">
        <section className="page-header">
          <div className="page-header-text">
            <div className="eyebrow">
              <span className="mono">{headerMeta.eyebrow}</span>
              {isPaused && (
                <span className="paused-pill">
                  <ShieldAlert size={12} /> CONTRACT PAUSED
                </span>
              )}
            </div>
            <h1>{headerMeta.title}</h1>
            <p>{headerMeta.desc}</p>
          </div>

          <TelemetryBar
            netStatus={netStatus}
            isPaused={isPaused}
            showToast={showToast}
          />
        </section>

        {walletError && (
          <div className="banner banner-error">
            <AlertTriangle size={16} />
            <span>{walletError}</span>
            <button
              type="button"
              className="icon-btn"
              onClick={clearWalletError}
            >
              <X size={15} />
            </button>
          </div>
        )}

        {activeTab === "verify" && (
          <VerifyView
            inspectRequest={inspectRequest}
            onShare={handleShareLink}
            showToast={showToast}
          />
        )}

        {activeTab === "activity" && (
          <ActivityView
            events={events}
            loading={eventsLoading}
            error={eventsError}
            onRefresh={refreshEvents}
            onInspect={handleInspectFromActivity}
            onGoToIssue={() => setActiveTab("issue")}
          />
        )}

        {activeTab === "issue" && (
          <IssueView
            account={account}
            isIssuer={isIssuer}
            isAdmin={isAdmin}
            isPaused={isPaused}
            onConnect={connectWallet}
            onRefreshAll={refreshAll}
            onRefreshEvents={refreshEvents}
            onPauseChanged={setIsPaused}
            onShare={handleShareLink}
            showToast={showToast}
          />
        )}
      </main>

      <Footer />
      <Toast toast={toast} />
    </div>
  );
}
