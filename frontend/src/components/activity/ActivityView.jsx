import { useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Loader2,
  RefreshCw,
  Search,
} from "lucide-react";
import { ETHERSCAN_BASE_URL } from "../../config/env";
import { formatUtcShort, shorten } from "../../utils/format";

export default function ActivityView({
  events,
  loading,
  error,
  onRefresh,
  onInspect,
  onGoToIssue,
}) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (ev) =>
        ev.certId?.toLowerCase().includes(q) ||
        ev.recipientName?.toLowerCase().includes(q) ||
        ev.courseName?.toLowerCase().includes(q) ||
        ev.actor?.toLowerCase().includes(q) ||
        ev.type.toLowerCase().includes(q),
    );
  }, [events, search]);

  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <h2>Recent Blockchain Events</h2>
          <p className="muted-sm">
            Data diambil real-time dari log event <code>CertificateIssued</code>{" "}
            & <code>CertificateRevoked</code> pada kontrak Sepolia.
          </p>
        </div>
        <div className="activity-controls">
          <div className="search-box">
            <Search size={14} />
            <input
              type="text"
              placeholder="Cari nama, program, atau 0x..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            className="btn btn-outline btn-sm"
            onClick={onRefresh}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? "spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {error && <div className="banner banner-error">{error}</div>}

      {loading && events.length === 0 ? (
        <div className="empty-state">
          <Loader2 size={24} className="spin" />
          <h3>Membaca Log Ethereum Sepolia...</h3>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <Activity size={24} strokeWidth={1.6} />
          </div>
          <h3>Belum Ada Aktivitas Tercatat</h3>
          <p>
            Terbitkan sertifikat pertama melalui <strong>Issuer Console</strong>{" "}
            untuk melihat catatan immutable muncul secara live di sini.
          </p>
          <button className="btn btn-primary btn-sm" onClick={onGoToIssue}>
            Buka Issuer Console
          </button>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Detail Kredensial</th>
                <th>Certificate ID</th>
                <th>Block / Time</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((ev, idx) => (
                <tr key={`${ev.txHash}-${idx}`}>
                  <td>
                    {ev.type === "ISSUED" ? (
                      <span
                        className={`event-tag ${
                          ev.isCurrentlyRevoked
                            ? "event-tag-muted"
                            : "event-tag-issued"
                        }`}
                      >
                        {ev.isCurrentlyRevoked ? "Issued (Revoked)" : "Issued"}
                      </span>
                    ) : (
                      <span className="event-tag event-tag-revoked">
                        Revoked
                      </span>
                    )}
                  </td>
                  <td>
                    {ev.type === "ISSUED" ? (
                      <div className="cell-stack">
                        <strong>{ev.recipientName}</strong>
                        <span className="muted-xs">{ev.courseName}</span>
                      </div>
                    ) : (
                      <div className="cell-stack">
                        <strong>Pencabutan Kredensial</strong>
                        <span className="muted-xs">Alasan: {ev.reason}</span>
                      </div>
                    )}
                  </td>
                  <td className="mono">{shorten(ev.certId, 10, 8)}</td>
                  <td>
                    <div className="cell-stack">
                      <span className="mono tabular">#{ev.blockNumber}</span>
                      <span className="muted-xs">
                        {formatUtcShort(ev.timestamp)}
                      </span>
                    </div>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        className="btn btn-outline btn-xs"
                        onClick={() => onInspect(ev.certId)}
                      >
                        Inspect
                      </button>
                      <a
                        className="icon-btn"
                        title="View transaction on Sepolia Etherscan"
                        href={`${ETHERSCAN_BASE_URL}/tx/${ev.txHash}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <ArrowUpRight size={14} />
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
