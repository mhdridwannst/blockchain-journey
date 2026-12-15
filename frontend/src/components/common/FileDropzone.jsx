import { useRef, useState } from "react";
import { FileCheck2, UploadCloud, X } from "lucide-react";
import { formatBytes } from "../../utils/format";

export default function FileDropzone({
  file,
  onSelect,
  onClear,
  compact = false,
  title = "Seret dokumen PDF / sertifikat ke sini, atau",
  subtitle,
}) {
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);

  const handleClear = () => {
    if (inputRef.current) inputRef.current.value = "";
    onClear();
  };

  return (
    <div
      className={`dropzone ${compact ? "dropzone-compact" : ""} ${
        dragActive ? "drag-active" : ""
      } ${file ? "has-file" : ""}`}
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragActive(false);
        const dropped = e.dataTransfer.files[0];
        if (dropped) onSelect(dropped);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        hidden
        onChange={(e) => {
          const picked = e.target.files[0];
          if (picked) onSelect(picked);
        }}
      />

      {!file ? (
        <>
          {!compact && (
            <div className="dropzone-icon">
              <UploadCloud size={21} />
            </div>
          )}
          <p className="dropzone-title">
            {title} <span>pilih file</span>
          </p>
          {subtitle && <p className="dropzone-sub">{subtitle}</p>}
        </>
      ) : (
        <div className="file-selected" onClick={(e) => e.stopPropagation()}>
          <div className="file-icon">
            <FileCheck2 size={compact ? 18 : 19} />
          </div>
          <div className="file-meta">
            <span className="file-name">{file.name}</span>
            <span className="file-size">{formatBytes(file.size)}</span>
          </div>
          <button type="button" className="icon-btn" onClick={handleClear}>
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
