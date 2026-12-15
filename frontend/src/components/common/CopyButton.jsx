import { useState } from "react";
import { Check, Copy } from "lucide-react";

export default function CopyButton({ text, title = "Copy", onCopied }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    onCopied?.();
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      className="icon-btn"
      title={title}
      onClick={handleCopy}
    >
      {copied ? <Check size={13} /> : <Copy size={13} />}
    </button>
  );
}
