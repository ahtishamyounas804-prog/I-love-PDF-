import React, {useRef, useState} from 'react';
import {Trash2, Plus, ChevronLeft, ChevronRight, PenTool, Type, Square, Highlighter, EyeOff, CheckSquare} from 'lucide-react';
import {AnnotationOverlay, PageThumbnail} from '../utils/pdfEngine';

interface InteractivePageCanvasProps {
  toolId: string;
  thumbnails: PageThumbnail[];
  overlays: AnnotationOverlay[];
  onChangeOverlays: (next: AnnotationOverlay[]) => void;
}

export const InteractivePageCanvas: React.FC<InteractivePageCanvasProps> = ({
  toolId,
  thumbnails,
  overlays,
  onChangeOverlays,
}) => {
  const [activePageIdx, setActivePageIdx] = useState(0);
  const [activeBrush, setActiveBrush] = useState<AnnotationOverlay['type']>(
    toolId === 'redact-pdf'
      ? 'redact'
      : toolId === 'sign-pdf'
        ? 'signature'
        : toolId === 'pdf-forms'
          ? 'form-text'
          : 'text'
  );
  const [textDraft, setTextDraft] = useState('Approved · Reviewed');
  const [colorDraft, setColorDraft] = useState('#E5322D');
  const [sigDataUrl, setSigDataUrl] = useState<string | null>(null);
  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawingSig, setIsDrawingSig] = useState(false);

  const safeIdx = Math.min(activePageIdx, Math.max(0, thumbnails.length - 1));
  const currentThumb = thumbnails[safeIdx];
  const pageOverlays = overlays.filter((o) => o.pageIndex === safeIdx);

  const handlePageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(2, Math.min(82, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(2, Math.min(88, ((e.clientY - rect.top) / rect.height) * 100));

    if (activeBrush === 'signature' && !sigDataUrl) {
      return;
    }

    const id = `ov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextItem: AnnotationOverlay = {
      id,
      pageIndex: safeIdx,
      type: activeBrush,
      xPct,
      yPct,
      wPct: activeBrush === 'form-check' ? 5 : activeBrush === 'redact' ? 28 : 24,
      hPct: activeBrush === 'form-check' ? 4 : activeBrush === 'highlight' ? 4 : 8,
      text: activeBrush === 'form-text' ? 'Recipient Name' : textDraft,
      color: colorDraft,
      fontSize: 14,
      imageDataUrl: activeBrush === 'signature' ? sigDataUrl || undefined : undefined,
      fieldName: activeBrush.startsWith('form-') ? `field_${overlays.length + 1}` : undefined,
      checked: activeBrush === 'form-check' ? true : undefined,
    };
    onChangeOverlays([...overlays, nextItem]);
  };

  const addQuickSampleOverlay = () => {
    const id = `ov-${Date.now()}`;
    const type: AnnotationOverlay['type'] =
      toolId === 'redact-pdf'
        ? 'redact'
        : toolId === 'pdf-forms'
          ? 'form-text'
          : toolId === 'sign-pdf' && sigDataUrl
            ? 'signature'
            : 'text';
    onChangeOverlays([
      ...overlays,
      {
        id,
        pageIndex: safeIdx,
        type,
        xPct: 14,
        yPct: 76,
        wPct: 30,
        hPct: 7,
        text: textDraft || 'Signed & Verified',
        color: colorDraft,
        fontSize: 15,
        imageDataUrl: type === 'signature' ? sigDataUrl || undefined : undefined,
        fieldName: `field_${overlays.length + 1}`,
      },
    ]);
  };

  // Signature pad drawing handlers
  const startSigDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    setIsDrawingSig(true);
  };

  const moveSigDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingSig) return;
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const endSigDraw = () => {
    if (!isDrawingSig) return;
    setIsDrawingSig(false);
    const canvas = sigCanvasRef.current;
    if (canvas) {
      setSigDataUrl(canvas.toDataURL('image/png'));
    }
  };

  const generateTypedSignature = () => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#1E293B';
    ctx.font = 'italic 600 28px Georgia, serif';
    ctx.fillText('Alex Morgan', 24, 52);
    setSigDataUrl(canvas.toDataURL('image/png'));
  };

  const clearSignature = () => {
    const canvas = sigCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    setSigDataUrl(null);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-[#E4E4EC] p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {toolId === 'edit-pdf' && (
            <>
              <button
                type="button"
                onClick={() => setActiveBrush('text')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  activeBrush === 'text' ? 'bg-[#33333B] text-white' : 'bg-[#F5F5FA] text-[#33333B]'
                }`}
              >
                <Type className="w-3.5 h-3.5" /> Add Text
              </button>
              <button
                type="button"
                onClick={() => setActiveBrush('highlight')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  activeBrush === 'highlight' ? 'bg-[#33333B] text-white' : 'bg-[#F5F5FA] text-[#33333B]'
                }`}
              >
                <Highlighter className="w-3.5 h-3.5" /> Highlight
              </button>
              <button
                type="button"
                onClick={() => setActiveBrush('rect')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  activeBrush === 'rect' ? 'bg-[#33333B] text-white' : 'bg-[#F5F5FA] text-[#33333B]'
                }`}
              >
                <Square className="w-3.5 h-3.5" /> Box Shape
              </button>
            </>
          )}

          {toolId === 'redact-pdf' && (
            <button
              type="button"
              onClick={() => setActiveBrush('redact')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#33333B] text-white cursor-pointer"
            >
              <EyeOff className="w-3.5 h-3.5" /> Click page to place Redaction Box
            </button>
          )}

          {toolId === 'pdf-forms' && (
            <>
              <button
                type="button"
                onClick={() => setActiveBrush('form-text')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  activeBrush === 'form-text' ? 'bg-[#33333B] text-white' : 'bg-[#F5F5FA] text-[#33333B]'
                }`}
              >
                <Type className="w-3.5 h-3.5" /> Text Field
              </button>
              <button
                type="button"
                onClick={() => setActiveBrush('form-check')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  activeBrush === 'form-check' ? 'bg-[#33333B] text-white' : 'bg-[#F5F5FA] text-[#33333B]'
                }`}
              >
                <CheckSquare className="w-3.5 h-3.5" /> Checkbox
              </button>
            </>
          )}

          {toolId === 'sign-pdf' && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#33333B] px-2">
              <PenTool className="w-3.5 h-3.5 text-[#376CB5]" />
              Draw or generate a signature below, then click on the page to place it
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {(activeBrush === 'text' || activeBrush === 'form-text') && (
            <input
              type="text"
              value={textDraft}
              onChange={(e) => setTextDraft(e.target.value)}
              aria-label="Annotation text"
              className="px-2.5 py-1 text-xs border border-[#DCDCE4] rounded-md w-40"
            />
          )}
          {toolId === 'edit-pdf' && (
            <input
              type="color"
              value={colorDraft}
              onChange={(e) => setColorDraft(e.target.value)}
              aria-label="Annotation color"
              className="w-7 h-7 rounded cursor-pointer border border-[#DCDCE4]"
            />
          )}
          <button
            type="button"
            onClick={addQuickSampleOverlay}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-[#F5F5FA] hover:bg-[#EAEAEF] text-[#33333B] rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Quick Place
          </button>
        </div>
      </div>

      {/* Signature Pad for Sign PDF */}
      {toolId === 'sign-pdf' && (
        <div className="bg-white rounded-xl border border-[#E4E4EC] p-4 flex flex-col sm:flex-row items-center gap-4">
          <canvas
            ref={sigCanvasRef}
            width={280}
            height={80}
            onPointerDown={startSigDraw}
            onPointerMove={moveSigDraw}
            onPointerUp={endSigDraw}
            onPointerLeave={endSigDraw}
            className="border border-dashed border-[#C7C7D4] rounded-lg bg-[#FAFAFD] cursor-crosshair touch-none"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={generateTypedSignature}
              className="px-3 py-1.5 text-xs font-semibold bg-[#376CB5] text-white rounded-lg hover:bg-[#2B5796] cursor-pointer"
            >
              Generate Sample Signature
            </button>
            <button
              type="button"
              onClick={clearSignature}
              className="px-3 py-1.5 text-xs font-semibold border border-[#DCDCE4] text-[#33333B] rounded-lg hover:bg-[#F5F5FA] cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Page Selector */}
      {thumbnails.length > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={safeIdx === 0}
            onClick={() => setActivePageIdx((p) => Math.max(0, p - 1))}
            aria-label="Previous page"
            className="p-1.5 rounded-lg bg-white border border-[#DCDCE4] disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold text-[#4E4E58] tabular-nums">
            Page {safeIdx + 1} of {thumbnails.length}
          </span>
          <button
            type="button"
            disabled={safeIdx >= thumbnails.length - 1}
            onClick={() => setActivePageIdx((p) => Math.min(thumbnails.length - 1, p + 1))}
            aria-label="Next page"
            className="p-1.5 rounded-lg bg-white border border-[#DCDCE4] disabled:opacity-40 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Interactive Page Surface */}
      {currentThumb && (
        <div className="flex justify-center">
          <div
            onClick={handlePageClick}
            className="relative bg-white shadow-lg border border-[#DCDCE4] select-none cursor-crosshair max-w-[520px] w-full"
          >
            <img
              src={currentThumb.dataUrl}
              alt={`PDF Page ${currentThumb.pageNumber}`}
              className="w-full h-auto block pointer-events-none"
            />
            {pageOverlays.map((ov) => (
              <div
                key={ov.id}
                onClick={(e) => e.stopPropagation()}
                style={{
                  left: `${ov.xPct}%`,
                  top: `${ov.yPct}%`,
                  width: `${ov.wPct}%`,
                  height: ov.type === 'text' ? 'auto' : `${ov.hPct}%`,
                }}
                className={`absolute group flex items-center justify-between px-1.5 py-0.5 text-xs ${
                  ov.type === 'redact'
                    ? 'bg-black text-white'
                    : ov.type === 'highlight'
                      ? 'bg-yellow-300/50 border border-yellow-500/40'
                      : ov.type === 'rect'
                        ? 'border-2 border-[#E5322D]'
                        : ov.type === 'form-text'
                          ? 'bg-blue-50/90 border border-blue-500 text-blue-900'
                          : ov.type === 'form-check'
                            ? 'bg-blue-50 border border-blue-600 justify-center font-bold text-blue-700'
                            : 'bg-white/90 border border-[#DCDCE4] shadow-xs font-semibold'
                }`}
              >
                {ov.type === 'signature' && ov.imageDataUrl ? (
                  <img src={ov.imageDataUrl} alt="Placed signature" className="w-full h-full object-contain" />
                ) : ov.type === 'form-check' ? (
                  <span>✓</span>
                ) : ov.type === 'redact' ? (
                  <span className="text-[10px] tracking-wider uppercase">Redacted</span>
                ) : (
                  <span style={{color: ov.color}} className="truncate">
                    {ov.text}
                  </span>
                )}
                <button
                  type="button"
                  aria-label="Remove annotation"
                  onClick={() => onChangeOverlays(overlays.filter((item) => item.id !== ov.id))}
                  className="ml-1 opacity-0 group-hover:opacity-100 p-0.5 rounded bg-white text-[#E5322D] shadow-xs cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
