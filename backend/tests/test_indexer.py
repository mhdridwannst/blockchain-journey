from types import SimpleNamespace
from indexer import EventIndexer


class FakeEventDecoder:
    def __init__(self, expected_kind: str):
        self.expected_kind = expected_kind

    def process_log(self, raw_log):
        if raw_log.get("_kind") != self.expected_kind:
            raise ValueError("Mismatched event signature")
        return {"args": raw_log["_args"]}


class FakeContract:
    def __init__(self):
        self.address = "0x2DFb841D4a25238eA88160B0791839a33844B13F"
        self.events = SimpleNamespace(
            CertificateIssued=lambda: FakeEventDecoder("ISSUED"),
            CertificateRevoked=lambda: FakeEventDecoder("REVOKED"),
        )


class FakeEth:
    def __init__(self, block_number: int, logs_by_range: dict):
        self.block_number = block_number
        self._logs_by_range = logs_by_range
        self.calls = []

    def get_logs(self, params):
        key = (params["fromBlock"], params["toBlock"])
        self.calls.append(key)
        return self._logs_by_range.get(key, [])


def test_chunked_sync_and_ttl_cache():
    cert_id = bytes.fromhex("aa" * 32)
    doc_hash = bytes.fromhex("bb" * 32)
    tx_hash = bytes.fromhex("cc" * 32)

    fake_log = {
        "transactionHash": tx_hash,
        "logIndex": 0,
        "blockNumber": 150,
        "_kind": "ISSUED",
        "_args": {
            "certId": cert_id,
            "documentHash": doc_hash,
            "issuer": "0xIssuerAddress",
            "recipientName": "Mhd. Ridwan",
            "courseName": "Telecommunications Engineering",
            "issuedAt": 1765795080,
        },
    }

    eth = FakeEth(block_number=250, logs_by_range={(100, 199): [fake_log]})
    w3 = SimpleNamespace(eth=eth)
    indexer = EventIndexer(w3=w3, contract=FakeContract(
    ), deploy_block=100, chunk_size=100, cache_ttl_sec=60)

    first = indexer.sync(force=False)
    assert first["cached"] is False
    assert first["synced_up_to_block"] == 250
    assert first["total_events"] == 1
    assert eth.calls == [(100, 199), (200, 250)]

    # Panggilan kedua dalam jendela TTL harus dilayani dari cache tanpa query RPC
    second = indexer.sync(force=False)
    assert second["cached"] is True
    assert len(eth.calls) == 2


def test_incremental_sync_marks_revoked_and_deduplicates():
    cert_id = bytes.fromhex("11" * 32)
    doc_hash = bytes.fromhex("22" * 32)

    issued_log = {
        "transactionHash": bytes.fromhex("33" * 32),
        "logIndex": 0,
        "blockNumber": 510,
        "_kind": "ISSUED",
        "_args": {
            "certId": cert_id,
            "documentHash": doc_hash,
            "issuer": "0xIssuer",
            "recipientName": "Alice",
            "courseName": "Blockchain Security",
            "issuedAt": 1000,
        },
    }
    revoked_log = {
        "transactionHash": bytes.fromhex("44" * 32),
        "logIndex": 1,
        "blockNumber": 525,
        "_kind": "REVOKED",
        "_args": {
            "certId": cert_id,
            "revokedBy": "0xIssuer",
            "reason": "Typo correction",
            "revokedAt": 2000,
        },
    }

    eth = FakeEth(block_number=520, logs_by_range={(500, 520): [issued_log]})
    indexer = EventIndexer(w3=SimpleNamespace(
        eth=eth), contract=FakeContract(), deploy_block=500, chunk_size=100)

    res1 = indexer.sync(force=True)
    assert res1["total_events"] == 1
    assert res1["events"][0]["is_currently_revoked"] is False

    # Blok maju ke 530 dengan event pencabutan baru — hanya rentang 521..530 yang dipindai
    eth.block_number = 530
    eth._logs_by_range[(521, 530)] = [revoked_log]

    res2 = indexer.sync(force=True)
    assert eth.calls == [(500, 520), (521, 530)]
    assert res2["total_events"] == 2
    assert res2["events"][0]["type"] == "REVOKED"
    assert res2["events"][1]["type"] == "ISSUED"
    assert res2["events"][1]["is_currently_revoked"] is True
