import time
from threading import Lock
from typing import Any


def _to_hex(value: Any) -> str:
    if isinstance(value, (bytes, bytearray)):
        hex_str = value.hex()
        return hex_str if hex_str.startswith("0x") else f"0x{hex_str}"
    return str(value)


class EventIndexer:
    """Chunked, incremental on-chain event indexer with TTL cache."""

    def __init__(
        self,
        w3,
        contract,
        deploy_block: int = 0,
        chunk_size: int = 9000,
        cache_ttl_sec: int = 15,
    ):
        self.w3 = w3
        self.contract = contract
        self.deploy_block = deploy_block
        self.chunk_size = chunk_size
        self.cache_ttl_sec = cache_ttl_sec

        self._lock = Lock()
        self._last_synced_block: int | None = None
        self._last_checked_at: float = 0.0
        self._issued_events: list[dict[str, Any]] = []
        self._revoked_events: list[dict[str, Any]] = []
        self._revoked_ids: set[str] = set()
        self._seen_keys: set[tuple[str, int]] = set()

    def _parse_log(self, raw_log) -> None:
        tx_hash = _to_hex(raw_log["transactionHash"])
        log_index = int(raw_log["logIndex"])
        dedup_key = (tx_hash, log_index)
        if dedup_key in self._seen_keys:
            return

        # Coba decode sebagai CertificateIssued
        try:
            decoded = self.contract.events.CertificateIssued().process_log(raw_log)
            args = decoded["args"]
            self._issued_events.append(
                {
                    "type": "ISSUED",
                    "cert_id": _to_hex(args["certId"]),
                    "document_hash": _to_hex(args["documentHash"]),
                    "actor": args["issuer"],
                    "recipient_name": args["recipientName"],
                    "course_name": args["courseName"],
                    "timestamp": int(args["issuedAt"]),
                    "tx_hash": tx_hash,
                    "block_number": int(raw_log["blockNumber"]),
                }
            )
            self._seen_keys.add(dedup_key)
            return
        except Exception:
            pass

        # Coba decode sebagai CertificateRevoked
        try:
            decoded = self.contract.events.CertificateRevoked().process_log(raw_log)
            args = decoded["args"]
            cert_id = _to_hex(args["certId"])
            self._revoked_ids.add(cert_id)
            self._revoked_events.append(
                {
                    "type": "REVOKED",
                    "cert_id": cert_id,
                    "actor": args["revokedBy"],
                    "reason": args["reason"],
                    "timestamp": int(args["revokedAt"]),
                    "tx_hash": tx_hash,
                    "block_number": int(raw_log["blockNumber"]),
                }
            )
            self._seen_keys.add(dedup_key)
        except Exception:
            pass

    def sync(self, force: bool = False) -> dict[str, Any]:
        with self._lock:
            now = time.monotonic()
            if (
                not force
                and self._last_synced_block is not None
                and (now - self._last_checked_at) < self.cache_ttl_sec
            ):
                return self._build_response(from_cache=True)

            latest_block = int(self.w3.eth.block_number)

            if self._last_synced_block is None:
                start_block = (
                    self.deploy_block
                    if self.deploy_block > 0
                    else max(0, latest_block - self.chunk_size)
                )
            else:
                start_block = self._last_synced_block + 1

            cursor = start_block
            while cursor <= latest_block:
                chunk_end = min(cursor + self.chunk_size - 1, latest_block)
                raw_logs = self.w3.eth.get_logs(
                    {
                        "address": self.contract.address,
                        "fromBlock": cursor,
                        "toBlock": chunk_end,
                    }
                )
                for raw_log in raw_logs:
                    self._parse_log(raw_log)
                cursor = chunk_end + 1

            self._last_synced_block = latest_block
            self._last_checked_at = now
            return self._build_response(from_cache=False)

    def _build_response(self, from_cache: bool) -> dict[str, Any]:
        enriched_issued = [
            {**ev, "is_currently_revoked": ev["cert_id"] in self._revoked_ids}
            for ev in self._issued_events
        ]
        merged = sorted(
            [*enriched_issued, *self._revoked_events],
            key=lambda item: (item["block_number"], item["timestamp"]),
            reverse=True,
        )
        return {
            "synced_up_to_block": self._last_synced_block,
            "deploy_block": self.deploy_block,
            "total_events": len(merged),
            "cached": from_cache,
            "events": merged,
        }
