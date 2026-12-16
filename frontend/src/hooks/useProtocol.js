import { useCallback, useEffect, useState } from "react";
import { fetchEventsApi, fetchHealth } from "../services/api";
import { fetchPausedState } from "../services/contract";

export function useProtocol() {
  const [netStatus, setNetStatus] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventsError, setEventsError] = useState("");

  const refreshTelemetry = useCallback(async () => {
    try {
      const status = await fetchHealth();
      setNetStatus(status);
    } catch {
      setNetStatus({ connected: false });
    }

    try {
      const paused = await fetchPausedState();
      setIsPaused(paused);
    } catch {
      // Biarkan state terakhir bila RPC sedang sibuk
    }
  }, []);

  const refreshEvents = useCallback(async (force = false) => {
    setEventsLoading(true);
    setEventsError("");
    try {
      const list = await fetchEventsApi(force);
      setEvents(list);
    } catch {
      setEventsError(
        "Gagal memuat event log dari FastAPI indexer. Klik Refresh untuk mencoba lagi.",
      );
    } finally {
      setEventsLoading(false);
    }
  }, []);

  const refreshAll = useCallback(() => {
    refreshTelemetry();
    refreshEvents(true);
  }, [refreshTelemetry, refreshEvents]);

  useEffect(() => {
    refreshTelemetry();
    refreshEvents(false);
  }, [refreshTelemetry, refreshEvents]);

  return {
    netStatus,
    isPaused,
    setIsPaused,
    events,
    eventsLoading,
    eventsError,
    refreshAll,
    refreshEvents: () => refreshEvents(true),
  };
}
