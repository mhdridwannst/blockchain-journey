import { useCallback, useEffect, useState } from "react";
import { fetchHealth } from "../services/api";
import { fetchPausedState, fetchRegistryEvents } from "../services/contract";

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

  const refreshEvents = useCallback(async () => {
    setEventsLoading(true);
    setEventsError("");
    try {
      const list = await fetchRegistryEvents();
      setEvents(list);
    } catch {
      setEventsError(
        "Gagal memuat event log dari Sepolia RPC. Klik Refresh untuk mencoba lagi.",
      );
    } finally {
      setEventsLoading(false);
    }
  }, []);

  const refreshAll = useCallback(() => {
    refreshTelemetry();
    refreshEvents();
  }, [refreshTelemetry, refreshEvents]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  return {
    netStatus,
    isPaused,
    setIsPaused,
    events,
    eventsLoading,
    eventsError,
    refreshAll,
    refreshEvents,
  };
}
