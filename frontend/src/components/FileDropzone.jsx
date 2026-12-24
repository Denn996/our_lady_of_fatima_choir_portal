import { useRef, useState } from "react";
import { FileCheck2, UploadCloud, X } from "lucide-react";
import { formatBytes } from "../utils/format";

export function FileDropzone({
  label,
  accept,
  file,
  onChange,
  required = false,
  hint,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files) => {
    const picked = files?.[0] || null;
    if (picked) onChange(picked);
  };

  return (
    <div>
      {label && (
        <label className="label-text">
          {label} {required && <span className="text-red-600">*</span>}
        </label>
      )}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`relative rounded-xl border-2 border-dashed p-3.5 text-center transition cursor-pointer ${
          dragging
            ? "border-[#c89b3c] bg-[#c89b3c]/10"
            : file
            ? "border-emerald-400 bg-emerald-50/60"
            : "border-[#d8ccb2] bg-[#faf8f4] hover:border-[#c89b3c]"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          required={required && !file}
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
        />
        {file ? (
          <div className="flex items-center justify-between gap-2 text-left">
            <div className="flex items-center gap-2 min-w-0">
              <FileCheck2 className="w-5 h-5 text-emerald-700 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#0f2544] truncate">{file.name}</div>
                <div className="text-[11px] text-[#1e242b]/60">{formatBytes(file.size)}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange(null);
                if (inputRef.current) inputRef.current.value = "";
              }}
              className="p-1 rounded-full hover:bg-red-100 text-red-600 cursor-pointer"
              aria-label="Clear file"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="py-1">
            <UploadCloud className="w-5 h-5 text-[#c89b3c] mx-auto mb-1" />
            <div className="text-xs font-semibold text-[#0f2544]">
              Click to browse or drag file here
            </div>
            {hint && <div className="text-[11px] text-[#1e242b]/55 mt-0.5">{hint}</div>}
          </div>
        )}
      </div>
    </div>
  );
}
