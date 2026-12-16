import hashlib
from fastapi.testclient import TestClient
import main

client = TestClient(main.app)


def test_hash_document_matches_sha256():
    payload = b"VeriChain deterministic test document"
    expected = "0x" + hashlib.sha256(payload).hexdigest()

    res = client.post(
        "/api/v1/hash-document",
        files={"file": ("sample.pdf", payload, "application/pdf")},
    )
    assert res.status_code == 200
    body = res.json()
    assert expected in body.values()


def test_verify_invalid_cert_id_returns_400():
    res = client.get("/api/v1/verify/id/not-a-valid-bytes32")
    assert res.status_code in (400, 422)


def test_verify_invalid_hash_returns_400():
    res = client.get("/api/v1/verify/hash/0x1234")
    assert res.status_code in (400, 422)


def test_events_endpoint_returns_indexer_payload(monkeypatch):
    mock_payload = {
        "synced_up_to_block": 12350780,
        "deploy_block": 12340000,
        "total_events": 1,
        "cached": True,
        "events": [
            {
                "type": "ISSUED",
                "cert_id": "0x" + "aa" * 32,
                "recipient_name": "Mhd. Ridwan",
                "course_name": "Hack the Box",
                "timestamp": 1765795080,
                "tx_hash": "0x" + "bb" * 32,
                "block_number": 12342286,
                "is_currently_revoked": False,
            }
        ],
    }

    monkeypatch.setattr(main.event_indexer, "sync",
                        lambda force=False: mock_payload)
    res = client.get("/api/v1/events")
    assert res.status_code == 200
    assert res.json()["total_events"] == 1
    assert res.json()["cached"] is True


def test_events_endpoint_handles_rpc_failure(monkeypatch):
    def _boom(force=False):
        raise RuntimeError("Sepolia RPC timeout")

    monkeypatch.setattr(main.event_indexer, "sync", _boom)
    res = client.get("/api/v1/events?force=true")
    assert res.status_code == 502
