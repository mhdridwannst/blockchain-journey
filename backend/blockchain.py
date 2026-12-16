import hashlib
import json
import os
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv
from web3 import Web3
from web3.exceptions import ContractLogicError

load_dotenv()

RPC_URL = os.getenv("SEPOLIA_RPC_URL",
                    "https://ethereum-sepolia-rpc.publicnode.com")
CONTRACT_ADDRESS = os.getenv("CONTRACT_ADDRESS", "")

if not CONTRACT_ADDRESS:
    raise RuntimeError("CONTRACT_ADDRESS belum diset di file .env")

w3 = Web3(Web3.HTTPProvider(RPC_URL))

ABI_PATH = Path(__file__).resolve().parent / "abi" / "VeriChain.json"
with open(ABI_PATH, "r", encoding="utf-8") as f:
    artifact = json.load(f)
    CONTRACT_ABI = artifact["abi"]

checksum_address = Web3.to_checksum_address(CONTRACT_ADDRESS)
contract = w3.eth.contract(address=checksum_address, abi=CONTRACT_ABI)


def compute_sha256_hex(file_bytes: bytes) -> str:
    """Menghitung hash SHA-256 dari byte file dalam format 0x... (bytes32)."""
    return "0x" + hashlib.sha256(file_bytes).hexdigest()


def hex_to_bytes32(hex_str: str) -> bytes:
    """Mengonversi string hex 64-karakter (dengan/tanpa 0x) menjadi bytes32."""
    clean = hex_str.lower().removeprefix("0x")
    if len(clean) != 64:
        raise ValueError(
            "Hash/ID harus tepat 32 byte (64 karakter heksadesimal).")
    return bytes.fromhex(clean)


def format_timestamp(unix_ts: int) -> str | None:
    if unix_ts == 0:
        return None
    return datetime.fromtimestamp(unix_ts, tz=timezone.utc).isoformat()


def get_network_status() -> dict:
    connected = w3.is_connected()
    return {
        "connected": connected,
        "network": "Ethereum Sepolia Testnet",
        "chain_id": w3.eth.chain_id if connected else None,
        "latest_block": w3.eth.block_number if connected else None,
        "contract_address": checksum_address,
        "total_certificates": contract.functions.totalCertificates().call() if connected else None,
        "etherscan_url": f"https://sepolia.etherscan.io/address/{checksum_address}",
    }


def verify_by_doc_hash(doc_hash_hex: str) -> dict:
    doc_hash_bytes = hex_to_bytes32(doc_hash_hex)
    exists, cert_id, recipient, course, issuer, issued_at, is_valid = (
        contract.functions.verifyByDocumentHash(doc_hash_bytes).call()
    )

    if not exists:
        return {
            "exists": False,
            "is_valid": False,
            "document_hash": "0x" + doc_hash_bytes.hex(),
            "message": "Dokumen tidak terdaftar di blockchain VeriChain (atau file telah dimodifikasi).",
        }

    return {
        "exists": True,
        "is_valid": is_valid,
        "status": "VALID" if is_valid else "REVOKED",
        "cert_id": Web3.to_hex(cert_id),
        "document_hash": "0x" + doc_hash_bytes.hex(),
        "recipient_name": recipient,
        "course_name": course,
        "issuer": issuer,
        "issued_at_unix": issued_at,
        "issued_at_utc": format_timestamp(issued_at),
        "etherscan_contract": f"https://sepolia.etherscan.io/address/{checksum_address}",
    }


def verify_by_cert_id(cert_id_hex: str) -> dict:
    cert_id_bytes = hex_to_bytes32(cert_id_hex)
    try:
        recipient, course, doc_hash, metadata_uri, issuer, issued_at, is_valid = (
            contract.functions.verifyCertificate(cert_id_bytes).call()
        )
    except ContractLogicError:
        return {
            "exists": False,
            "is_valid": False,
            "cert_id": "0x" + cert_id_bytes.hex(),
            "message": "Certificate ID tidak ditemukan di blockchain.",
        }

    return {
        "exists": True,
        "is_valid": is_valid,
        "status": "VALID" if is_valid else "REVOKED",
        "cert_id": "0x" + cert_id_bytes.hex(),
        "recipient_name": recipient,
        "course_name": course,
        "document_hash": Web3.to_hex(doc_hash),
        "metadata_uri": metadata_uri,
        "issuer": issuer,
        "issued_at_unix": issued_at,
        "issued_at_utc": format_timestamp(issued_at),
        "etherscan_contract": f"https://sepolia.etherscan.io/address/{checksum_address}",
    }
