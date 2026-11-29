import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, Sparkles, X } from 'lucide-react';

export interface RenderCaptureData {
  dataUrl: string;
  filename: string;
  title: string;
  width: number;
  height: number;
}

interface RenderPreviewModalProps {
  capture: RenderCaptureData | null;
  onClose: () => void;
}

export const RenderPreviewModal: React.FC<RenderPreviewModalProps> = ({ capture, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    setCopied(false);
    setDownloaded(false);
  }, [capture]);

  useEffect(() => {
    if (!capture) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [capture, onClose]);

  if (!capture) return null;

  const handleDownload = () => {
    try {
      const a = document.createElement('a');
      a.href = capture.dataUrl;
      a.download = capture.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setDownloaded(true);
      window.setTimeout(() => setDownloaded(false), 2000);
    } catch {
      // Safe no-op if blocked in restricted sandbox
    }
  };

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        const res = await fetch(capture.dataUrl);
        const blob = await res.blob();
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // Clipboard API may be restricted inside cross-origin iframe
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="3D Studio Render Preview"
      data-testid="render-preview-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-2xl bg-[#FAF7F1] dark:bg-[#0D1017] border border-[#DDD4C4] dark:border-[#252C3B] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E5DEC9] dark:border-[#1E2432]">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#0F2143] dark:bg-[#5294FF] text-[#FAF7F1] dark:text-[#07080A]">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[#0F2143] dark:text-[#F5F2EB] leading-tight">
                {capture.title}
              </h3>
              <p className="text-[11px] font-mono text-[#5B6B82] dark:text-[#8E98AC]">
                Studio 3D Render · {capture.width} × {capture.height} PNG
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close render preview"
            className="p-1.5 rounded-lg text-[#4D5E78] dark:text-[#9BA4B5] hover:bg-[#EDE6D8] dark:hover:bg-[#19202E]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 bg-[#E9E2D4] dark:bg-[#06080D] flex items-center justify-center">
          <img
            src={capture.dataUrl}
            alt={capture.title}
            data-testid="render-preview-image"
            className="max-h-[62vh] w-auto max-w-full rounded-xl border border-[#D4CBB8] dark:border-[#222836] shadow-lg object-contain"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-[#FAF7F1] dark:bg-[#0D1017] border-t border-[#E5DEC9] dark:border-[#1E2432]">
          <span className="text-xs text-[#5B6B82] dark:text-[#8E98AC] font-mono truncate">
            {capture.filename}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#C6BAA6] dark:border-[#30384A] bg-white dark:bg-[#141925] text-[#0F2143] dark:text-[#F5F2EB] hover:bg-[#F3EDE0] dark:hover:bg-[#1C2333]"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy PNG'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#0F2143] hover:bg-[#17305F] dark:bg-[#5294FF] dark:hover:bg-[#6EA7FF] text-[#FAF7F1] dark:text-[#07080A] shadow-xs"
            >
              {downloaded ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
              <span>{downloaded ? 'Saved!' : 'Download PNG'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
