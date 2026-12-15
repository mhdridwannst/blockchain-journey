from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from blockchain import (
    compute_sha256_hex,
    get_network_status,
    verify_by_cert_id,
    verify_by_doc_hash,
)

app = FastAPI(
    title="VeriChain Verification API",
    description="Public Gateway API untuk menghitung hash SHA-256 dokumen dan memverifikasi keaslian sertifikat langsung ke Ethereum Sepolia.",
    version="1.0.0",
)

# Izinkan akses dari Frontend DApp (Fase 4)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/v1/health", tags=["System"])
def health_check():
    """Mengecek status koneksi ke node Ethereum Sepolia & kontrak VeriChain."""
    return get_network_status()


@app.post("/api/v1/hash-document", tags=["Document"])
async def hash_document(file: UploadFile = File(...)):
    """Menghitung hash SHA-256 (bytes32) dari file yang diunggah tanpa menyimpannya ke server."""
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="File kosong.")

    return {
        "filename": file.filename,
        "size_bytes": len(content),
        "document_hash": compute_sha256_hex(content),
    }


@app.post("/api/v1/verify/file", tags=["Verification"])
async def verify_uploaded_file(file: UploadFile = File(...)):
    """Upload file PDF/sertifikat untuk memverifikasi keasliannya secara on-chain."""
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="File kosong.")

    doc_hash = compute_sha256_hex(content)
    result = verify_by_doc_hash(doc_hash)
    result["filename"] = file.filename
    return result


@app.get("/api/v1/verify/hash/{document_hash}", tags=["Verification"])
def verify_document_hash(document_hash: str):
    """Verifikasi sertifikat menggunakan SHA-256 document hash (0x...)."""
    try:
        return verify_by_doc_hash(document_hash)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/v1/verify/id/{cert_id}", tags=["Verification"])
def verify_certificate_id(cert_id: str):
    """Verifikasi sertifikat menggunakan Certificate ID (0x...)."""
    try:
        return verify_by_cert_id(cert_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
