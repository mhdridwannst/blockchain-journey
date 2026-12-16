const BYTES32_REGEX = /^0x[0-9a-fA-F]{64}$/;

function splitCsvLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseBatchCsv(rawText) {
  const clean = rawText.replace(/^\uFEFF/, "").trim();
  if (!clean) {
    return { rows: [], errors: ["File CSV kosong."] };
  }

  const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return {
      rows: [],
      errors: ["CSV harus berisi baris header dan minimal 1 baris data."],
    };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idxRecipient = headers.indexOf("recipient_name");
  const idxCourse = headers.indexOf("course_name");
  const idxHash = headers.indexOf("document_hash");
  const idxMetadata = headers.indexOf("metadata_uri");

  if (idxRecipient === -1 || idxCourse === -1 || idxHash === -1) {
    return {
      rows: [],
      errors: [
        "Header wajib: recipient_name, course_name, document_hash (opsional: metadata_uri).",
      ],
    };
  }

  const rows = [];
  const errors = [];
  const seenHashes = new Set();

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const lineNo = i + 1;

    const recipientName = cols[idxRecipient] || "";
    const courseName = cols[idxCourse] || "";
    const documentHash = cols[idxHash] || "";
    const metadataURI = idxMetadata !== -1 ? cols[idxMetadata] || "" : "";

    if (!recipientName || !courseName) {
      errors.push(
        `Baris ${lineNo}: recipient_name dan course_name tidak boleh kosong.`,
      );
      continue;
    }

    if (!BYTES32_REGEX.test(documentHash)) {
      errors.push(
        `Baris ${lineNo}: document_hash bukan format bytes32 hex (0x + 64 karakter hex).`,
      );
      continue;
    }

    const normalizedHash = documentHash.toLowerCase();
    if (seenHashes.has(normalizedHash)) {
      errors.push(`Baris ${lineNo}: duplikat document_hash di dalam file CSV.`);
      continue;
    }
    seenHashes.add(normalizedHash);

    rows.push({ recipientName, courseName, documentHash, metadataURI });
  }

  return { rows, errors };
}

export function downloadSampleBatchCsv() {
  const sample = [
    "recipient_name,course_name,document_hash,metadata_uri",
    "Budi Santoso,Sarjana Teknik Telekomunikasi,0x1111111111111111111111111111111111111111111111111111111111111111,ipfs://QmSample1",
    "Siti Rahma,Magister Keamanan Siber,0x2222222222222222222222222222222222222222222222222222222222222222,",
  ].join("\n");

  const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "verichain-batch-template.csv";
  a.click();
  URL.revokeObjectURL(url);
}
