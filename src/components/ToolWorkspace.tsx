import React, {useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Loader2,
  Plus,
  RotateCw,
  Trash2,
  Upload,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import {PDF_TOOLS, PdfToolDef} from '../data/tools';
import {ToolIcon} from './ToolIcon';
import {
  AnnotationOverlay,
  LoadedPdfFile,
  PageThumbnail,
  ProcessResult,
  addPageNumbers,
  addWatermark,
  applyAnnotationsAndForms,
  compareTwoPdfs,
  compressPdf,
  convertPdfToOfficeOrMarkdown,
  createSamplePdf,
  cropPdf,
  imagesToPdf,
  loadPdfFile,
  mergePdfs,
  organizePdf,
  pdfToJpg,
  processAiPdf,
  renderPdfThumbnails,
  rotatePdf,
  securityOrStandardizePdf,
  splitPdf,
  textOrHtmlToPdf,
} from '../utils/pdfEngine';
import {
  GridPosition,
  WorkflowStep,
  formatBytes,
  normalizeRotation,
  parsePageRanges,
  validateWorkflowSteps,
} from '../utils/pdfLogic';
import {InteractivePageCanvas} from './InteractivePageCanvas';

interface ToolWorkspaceProps {
  tool: PdfToolDef;
  initialSampleLoad?: boolean;
  preloadedPdf?: File | null;
  onBackHome: () => void;
  onSwitchTool: (toolId: string, passFile?: File) => void;
}

const GRID_POSITIONS: GridPosition[] = [
  'top-left',
  'top-center',
  'top-right',
  'middle-left',
  'middle-center',
  'middle-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];

export const ToolWorkspace: React.FC<ToolWorkspaceProps> = ({
  tool,
  preloadedPdf,
  onBackHome,
  onSwitchTool,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pdfFiles, setPdfFiles] = useState<LoadedPdfFile[]>([]);
  const [imageFiles, setImageFiles] = useState<{id: string; file: File; previewUrl: string}[]>([]);
  const [thumbnails, setThumbnails] = useState<PageThumbnail[]>([]);
  const [textInput, setTextInput] = useState(
    tool.id === 'html-to-pdf'
      ? '<h1>Quarterly Operations Brief</h1>\n<p>Prepared for executive review. Key productivity metrics improved by 38% across document pipelines.</p>'
      : ''
  );
  const [docTitle, setDocTitle] = useState('Converted Document');

  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  // Tool-specific options
  const [splitMode, setSplitMode] = useState<'ranges' | 'extract-all'>('ranges');
  const [splitRangeStr, setSplitRangeStr] = useState('1-2');
  const [compressLevel, setCompressLevel] = useState<'extreme' | 'recommended' | 'less'>(
    'recommended'
  );
  const [pageRotations, setPageRotations] = useState<number[]>([]);
  const [organizePlan, setOrganizePlan] = useState<
    {uid: string; sourceIndex: number; label: string; thumbUrl?: string; rotation: number}[]
  >([]);
  const [wmText, setWmText] = useState('CONFIDENTIAL');
  const [wmPosition, setWmPosition] = useState<GridPosition>('middle-center');
  const [wmOpacity, setWmOpacity] = useState(0.32);
  const [wmRotation, setWmRotation] = useState(35);
  const [wmFontSize, setWmFontSize] = useState(44);
  const [wmColor, setWmColor] = useState('#E5322D');
  const [wmMosaic, setWmMosaic] = useState(false);

  const [pnPosition, setPnPosition] = useState<GridPosition>('bottom-center');
  const [pnTemplate, setPnTemplate] = useState<'number' | 'slash' | 'of' | 'page-of'>('number');
  const [pnStartFrom, setPnStartFrom] = useState(1);
  const [pnFontSize, setPnFontSize] = useState(12);

  const [cropMargins, setCropMargins] = useState({top: 8, right: 8, bottom: 8, left: 8});
  const [jpgQuality, setJpgQuality] = useState<'high' | 'standard'>('high');
  const [imgOrientation, setImgOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [imgMargin, setImgMargin] = useState<'none' | 'small' | 'big'>('small');
  const [passwordInput, setPasswordInput] = useState('');
  const [aiSummaryLength, setAiSummaryLength] = useState<'concise' | 'detailed' | 'bullets'>(
    'concise'
  );
  const [translateLang, setTranslateLang] = useState('Spanish');
  const [overlays, setOverlays] = useState<AnnotationOverlay[]>([]);
  const [workflowSteps, setWorkflowSteps] = useState<WorkflowStep[]>([
    {id: 'step-1', toolId: 'watermark-pdf', label: 'Add Watermark'},
    {id: 'step-2', toolId: 'page-numbers', label: 'Add Page Numbers'},
    {id: 'step-3', toolId: 'compress-pdf', label: 'Compress PDF'},
  ]);

  // Reset state when switching tools
  useEffect(() => {
    setPdfFiles([]);
    setImageFiles([]);
    setThumbnails([]);
    setResult(null);
    setErrorMsg(null);
    setOverlays([]);
    setPageRotations([]);
    setOrganizePlan([]);
    setPasswordInput('');
    if (tool.id === 'html-to-pdf') {
      setTextInput(
        '<h1>Quarterly Operations Brief</h1>\n<p>Prepared for executive review. Key productivity metrics improved by 38% across document pipelines.</p>'
      );
    } else if (tool.id === 'word-to-pdf' || tool.id === 'powerpoint-to-pdf') {
      setTextInput('');
    } else if (tool.id === 'excel-to-pdf') {
      setTextInput('');
    }

    if (preloadedPdf) {
      void handleIncomingFiles([preloadedPdf]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.id, preloadedPdf]);

  const isImageInputTool = tool.id === 'jpg-to-pdf' || tool.id === 'scan-to-pdf';
  const isTextSourceTool =
    tool.id === 'html-to-pdf' ||
    tool.id === 'word-to-pdf' ||
    tool.id === 'powerpoint-to-pdf' ||
    tool.id === 'excel-to-pdf';

  const handleIncomingFiles = async (incoming: File[]) => {
    if (incoming.length === 0) return;
    setErrorMsg(null);
    setResult(null);
    setIsLoadingFiles(true);

    try {
      if (isImageInputTool) {
        const mapped = incoming.map((f) => ({
          id: `${f.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          file: f,
          previewUrl: URL.createObjectURL(f),
        }));
        setImageFiles((prev) => (tool.multiple ? [...prev, ...mapped] : mapped));
      } else if (isTextSourceTool) {
        const first = incoming[0];
        const txt = await first.text();
        setDocTitle(first.name.replace(/\.[^.]+$/, ''));
        setTextInput(txt);
      } else {
        const loadedList: LoadedPdfFile[] = [];
        for (const f of incoming) {
          const loaded = await loadPdfFile(f);
          try {
            const firstThumbs = await renderPdfThumbnails(loaded.bytes, 0.35, 1);
            loaded.firstPageThumbUrl = firstThumbs[0]?.dataUrl;
          } catch {
            // Keep icon fallback if preview thumbnail cannot be rendered
          }
          loadedList.push(loaded);
        }

        const nextFiles = tool.multiple ? [...pdfFiles, ...loadedList] : [loadedList[0]];

        if (nextFiles.length > 0) {
          const primary = nextFiles[0];
          let thumbs: PageThumbnail[] = [];
          try {
            thumbs = await renderPdfThumbnails(primary.bytes, 0.45, 24);
          } catch {
            thumbs = [];
          }
          setThumbnails(thumbs);
          setPageRotations(new Array(primary.pageCount).fill(0));
          setOrganizePlan(
            Array.from({length: primary.pageCount}, (_, idx) => ({
              uid: `pg-${idx}-${Date.now()}`,
              sourceIndex: idx,
              label: `Page ${idx + 1}`,
              thumbUrl: thumbs[idx]?.dataUrl,
              rotation: 0,
            }))
          );
          if (primary.pageCount === 1) {
            setSplitRangeStr('1');
          } else {
            setSplitRangeStr(`1-${Math.min(2, primary.pageCount)}`);
          }
        }
        setPdfFiles(nextFiles);
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to read that file. Verify it is a valid PDF.'
      );
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const handleLoadSample = async () => {
    setErrorMsg(null);
    if (isImageInputTool) {
      // Generate clean sample PNG image on canvas
      const createSampleImg = (title: string, bg: string): Promise<File> =>
        new Promise((resolve) => {
          const canvas = document.createElement('canvas');
          canvas.width = 600;
          canvas.height = 800;
          const ctx = canvas.getContext('2d')!;
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, 600, 800);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(40, 40, 520, 720);
          ctx.fillStyle = '#33333B';
          ctx.font = 'bold 28px sans-serif';
          ctx.fillText(title, 72, 120);
          ctx.fillStyle = '#6E6E78';
          ctx.font = '18px sans-serif';
          ctx.fillText('Sample scanned document page generated in browser.', 72, 170);
          ctx.fillStyle = '#E5322D';
          ctx.fillRect(72, 210, 120, 6);
          canvas.toBlob((blob) => {
            resolve(new File([blob!], `${title.toLowerCase().replace(/\s+/g, '_')}.png`, {type: 'image/png'}));
          }, 'image/png');
        });
      const img1 = await createSampleImg('Scanned Receipt 01', '#F0F1F6');
      const img2 = await createSampleImg('Signed Addendum 02', '#EAECEF');
      await handleIncomingFiles([img1, img2]);
      return;
    }

    if (isTextSourceTool) {
      if (tool.id === 'excel-to-pdf') {
        setDocTitle('Q4_Revenue_Summary');
        setTextInput('Department,Q3 Revenue,Q4 Revenue,Growth\nEngineering,$142,000,$198,000,+39%\nDesign,$84,000,$112,000,+33%\nOperations,$61,000,$79,500,+30%');
      } else if (tool.id === 'html-to-pdf') {
        setDocTitle('Executive_Summary_Webpage');
        setTextInput(
          '<h1>Executive Product Launch Brief</h1>\n<p>All 32 browser PDF utilities operate with zero upload latency and instant preview.</p>\n<ul><li>Client-side merging and splitting</li><li>Visual page rotation and cropping</li></ul>'
        );
      } else {
        setDocTitle('Project_Proposal_2026');
        setTextInput(
          'Project Proposal: Enterprise Document Pipeline\n\nOverview\nThis document outlines the rollout of browser-based PDF tools across regional teams.\n\nMilestones\n1. Integrate document merging and archival PDF/A conversion.\n2. Standardize automated watermarking across client deliverables.'
        );
      }
      return;
    }

    if (tool.id === 'merge-pdf' || tool.id === 'create-workflow') {
      const f1 = await createSamplePdf('report');
      const f2 = await createSamplePdf('invoice');
      await handleIncomingFiles([f1, f2]);
    } else if (tool.id === 'compare-pdf') {
      const f1 = await createSamplePdf('report');
      const f2 = await createSamplePdf('contract');
      await handleIncomingFiles([f1, f2]);
    } else {
      const f = await createSamplePdf(
        tool.id === 'sign-pdf' || tool.id === 'pdf-forms' || tool.id === 'redact-pdf'
          ? 'contract'
          : 'report'
      );
      await handleIncomingFiles([f]);
    }
  };

  const hasWorkspaceContent =
    pdfFiles.length > 0 || imageFiles.length > 0 || (isTextSourceTool && textInput.trim().length > 0);

  const handleRunProcess = async () => {
    setErrorMsg(null);
    setIsProcessing(true);

    try {
      let res: ProcessResult;
      const primary = pdfFiles[0];

      switch (tool.id) {
        case 'merge-pdf':
          if (pdfFiles.length < 2) {
            throw new Error('Add at least 2 PDF files to merge them together.');
          }
          res = await mergePdfs(pdfFiles);
          break;

        case 'split-pdf':
          res = await splitPdf(primary, splitMode, splitRangeStr);
          break;

        case 'compress-pdf':
          res = await compressPdf(primary, compressLevel);
          break;

        case 'rotate-pdf':
          res = await rotatePdf(primary, pageRotations);
          break;

        case 'organize-pdf':
          res = await organizePdf(
            primary,
            organizePlan.map((p) => ({sourceIndex: p.sourceIndex, rotation: p.rotation}))
          );
          break;

        case 'page-numbers':
          res = await addPageNumbers(primary, {
            position: pnPosition,
            marginPt: 24,
            fontSize: pnFontSize,
            startFrom: pnStartFrom,
            template: pnTemplate,
            colorHex: '#33333B',
          });
          break;

        case 'watermark-pdf':
          res = await addWatermark(primary, {
            text: wmText,
            position: wmPosition,
            opacity: wmOpacity,
            rotation: wmRotation,
            fontSize: wmFontSize,
            colorHex: wmColor,
            mosaic: wmMosaic,
          });
          break;

        case 'crop-pdf':
          res = await cropPdf(primary, cropMargins);
          break;

        case 'edit-pdf':
        case 'sign-pdf':
        case 'redact-pdf':
        case 'pdf-forms':
          if (overlays.length === 0) {
            throw new Error(
              `Click anywhere on the document page (or press "Quick Place") to add at least one item before saving.`
            );
          }
          res = await applyAnnotationsAndForms(primary, overlays, tool.title);
          break;

        case 'pdf-to-jpg':
          res = await pdfToJpg(primary, jpgQuality);
          break;

        case 'jpg-to-pdf':
        case 'scan-to-pdf':
          res = await imagesToPdf(
            imageFiles.map((i) => i.file),
            {
              orientation: imgOrientation,
              margin: imgMargin,
              scanEnhance: tool.id === 'scan-to-pdf',
            }
          );
          break;

        case 'pdf-to-word':
          res = await convertPdfToOfficeOrMarkdown(primary, 'word');
          break;

        case 'pdf-to-powerpoint':
          res = await convertPdfToOfficeOrMarkdown(primary, 'powerpoint');
          break;

        case 'pdf-to-excel':
          res = await convertPdfToOfficeOrMarkdown(primary, 'excel');
          break;

        case 'pdf-to-markdown':
          res = await convertPdfToOfficeOrMarkdown(primary, 'markdown');
          break;

        case 'ocr-pdf':
          res = await convertPdfToOfficeOrMarkdown(primary, 'ocr');
          break;

        case 'html-to-pdf':
        case 'word-to-pdf':
        case 'powerpoint-to-pdf':
        case 'excel-to-pdf':
          res = await textOrHtmlToPdf(textInput, docTitle, tool.id === 'html-to-pdf');
          break;

        case 'protect-pdf':
          res = await securityOrStandardizePdf(primary, 'protect', passwordInput);
          break;

        case 'unlock-pdf':
          res = await securityOrStandardizePdf(primary, 'unlock');
          break;

        case 'repair-pdf':
          res = await securityOrStandardizePdf(primary, 'repair');
          break;

        case 'pdf-to-pdfa':
          res = await securityOrStandardizePdf(primary, 'pdfa');
          break;

        case 'compare-pdf':
          if (pdfFiles.length < 2) {
            throw new Error('Select 2 PDF files to compare differences.');
          }
          res = await compareTwoPdfs(pdfFiles[0], pdfFiles[1]);
          break;

        case 'ai-summarizer':
          res = await processAiPdf(primary, 'summarize', {summaryLength: aiSummaryLength});
          break;

        case 'translate-pdf':
          res = await processAiPdf(primary, 'translate', {targetLanguage: translateLang});
          break;

        case 'create-workflow': {
          const check = validateWorkflowSteps(workflowSteps);
          if (!check.valid) throw new Error(check.error);

          let currentFile = primary;
          if (pdfFiles.length > 1) {
            const merged = await mergePdfs(pdfFiles);
            currentFile = await loadPdfFile(
              new File([merged.blob], 'workflow_merged.pdf', {type: 'application/pdf'})
            );
          }

          for (const step of workflowSteps) {
            let stepOut: ProcessResult | null = null;
            if (step.toolId === 'watermark-pdf') {
              stepOut = await addWatermark(currentFile, {
                text: wmText || 'WORKFLOW',
                position: 'middle-center',
                opacity: 0.25,
                rotation: 35,
                fontSize: 42,
                colorHex: '#E5322D',
                mosaic: false,
              });
            } else if (step.toolId === 'page-numbers') {
              stepOut = await addPageNumbers(currentFile, {
                position: 'bottom-center',
                marginPt: 24,
                fontSize: 12,
                startFrom: 1,
                template: 'page-of',
                colorHex: '#33333B',
              });
            } else if (step.toolId === 'compress-pdf') {
              stepOut = await compressPdf(currentFile, 'recommended');
            } else if (step.toolId === 'rotate-pdf') {
              stepOut = await rotatePdf(
                currentFile,
                new Array(currentFile.pageCount).fill(90)
              );
            } else if (step.toolId === 'pdf-to-pdfa') {
              stepOut = await securityOrStandardizePdf(currentFile, 'pdfa');
            }
            if (stepOut) {
              currentFile = await loadPdfFile(
                new File([stepOut.blob], stepOut.filename, {type: 'application/pdf'})
              );
            }
          }

          res = {
            blob: new Blob([currentFile.bytes.buffer as ArrayBuffer], {type: 'application/pdf'}),
            filename: 'workflow_output.pdf',
            mimeType: 'application/pdf',
            summaryTitle: 'Custom workflow completed!',
            summaryDetail: `Executed ${workflowSteps.length} chained operations (${workflowSteps.map((s) => s.label).join(' → ')}).`,
            canChainAsPdf: true,
            outputBytes: currentFile.bytes,
          };
          break;
        }

        default:
          throw new Error('Tool execution is unavailable.');
      }

      setResult(res);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Processing failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const splitPreviewValidation =
    tool.id === 'split-pdf' && pdfFiles[0] && splitMode === 'ranges'
      ? parsePageRanges(splitRangeStr, pdfFiles[0].pageCount)
      : null;

  // 1. COMPLETED STATE
  if (result) {
    return (
      <main className="min-h-[calc(100vh-60px)] bg-[#F5F5FA] py-12 px-4">
        <div className="max-w-[820px] mx-auto bg-white rounded-2xl border border-[#E4E4EC] shadow-sm p-8 sm:p-10 text-center">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#EAF7DF] text-[#5B9828] flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-[28px] sm:text-[32px] font-bold text-[#33333B]">
            {result.summaryTitle}
          </h1>
          <p className="mt-2 text-[15px] text-[#6E6E78]">{result.summaryDetail}</p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => triggerDownload(result.blob, result.filename)}
              className="inline-flex items-center gap-2.5 px-8 py-4 bg-[#E5322D] hover:bg-[#C92420] text-white font-bold text-[17px] rounded-xl shadow-md transition-colors cursor-pointer"
            >
              <Download className="w-5 h-5" aria-hidden="true" />
              <span>Download {result.filename}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setPdfFiles([]);
                setImageFiles([]);
                setThumbnails([]);
              }}
              className="px-5 py-4 bg-[#F5F5FA] hover:bg-[#EAEAEF] text-[#33333B] font-semibold text-sm rounded-xl transition-colors cursor-pointer"
            >
              Process another file
            </button>
          </div>

          {result.outputImages && result.outputImages.length > 0 && (
            <div className="mt-8 pt-6 border-t border-[#EAEAEF] text-left">
              <div className="text-sm font-bold text-[#33333B] mb-3">
                Exported Images ({result.outputImages.length})
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {result.outputImages.map((img) => (
                  <div key={img.name} className="border border-[#EAEAEF] rounded-lg p-2 bg-[#FAFAFD]">
                    <img src={img.dataUrl} alt={img.name} className="w-full h-32 object-contain" />
                    <div className="mt-1.5 text-[11px] text-[#6E6E78] truncate">{img.name}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.diffLines && result.diffLines.length > 0 && (
            <div className="mt-8 pt-6 border-t border-[#EAEAEF] text-left">
              <div className="text-sm font-bold text-[#33333B] mb-3">Side-by-Side Diff Report</div>
              <div className="max-h-72 overflow-y-auto rounded-xl border border-[#E4E4EC] bg-[#FAFAFD] p-4 font-mono text-xs space-y-1">
                {result.diffLines.map((line, i) => (
                  <div
                    key={i}
                    className={`px-2 py-0.5 rounded ${
                      line.type === 'added'
                        ? 'bg-emerald-50 text-emerald-800'
                        : line.type === 'removed'
                          ? 'bg-red-50 text-red-800'
                          : 'text-[#4E4E58]'
                    }`}
                  >
                    {line.type === 'added' ? '+ ' : line.type === 'removed' ? '- ' : '  '}
                    {line.text}
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.outputPreviewText && !result.diffLines && (
            <div className="mt-8 pt-6 border-t border-[#EAEAEF] text-left">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-[#33333B]">Output Preview</span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(result.outputPreviewText || '');
                    setCopiedText(true);
                    setTimeout(() => setCopiedText(false), 1800);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#33333B] hover:text-[#E5322D] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedText ? 'Copied!' : 'Copy text'}
                </button>
              </div>
              <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[#E4E4EC] bg-[#FAFAFD] p-4 text-xs text-[#33333B] font-mono leading-relaxed">
                {result.outputPreviewText}
              </pre>
            </div>
          )}

          {result.canChainAsPdf && (
            <div className="mt-8 pt-6 border-t border-[#EAEAEF]">
              <div className="text-xs font-bold uppercase tracking-wider text-[#6E6E78] mb-3">
                Continue working on this PDF
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {['compress-pdf', 'watermark-pdf', 'page-numbers', 'rotate-pdf', 'protect-pdf'].map(
                  (nextId) => {
                    const nextTool = PDF_TOOLS.find((t) => t.id === nextId);
                    if (!nextTool || nextId === tool.id) return null;
                    return (
                      <button
                        key={nextId}
                        type="button"
                        onClick={() => {
                          const nextFile = new File([result.blob], result.filename, {
                            type: 'application/pdf',
                          });
                          onSwitchTool(nextId, nextFile);
                        }}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E4E4EC] bg-white hover:bg-[#F5F5FA] text-xs font-semibold text-[#33333B] cursor-pointer"
                      >
                        <ToolIcon
                          toolId={nextTool.id}
                          bg={nextTool.iconBg}
                          accent={nextTool.iconAccent}
                          size={18}
                        />
                        <span>{nextTool.title}</span>
                      </button>
                    );
                  }
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    );
  }

  // 2. EMPTY / UPLOAD STATE
  if (!hasWorkspaceContent) {
    return (
      <main
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const dropped = Array.from(e.dataTransfer.files);
          void handleIncomingFiles(dropped);
        }}
        className={`min-h-[calc(100vh-60px)] ilovepdf-hero-bg py-12 px-4 transition-colors ${
          isDragging ? 'ring-4 ring-inset ring-[#E5322D]/30 bg-[#FFF5F5]' : ''
        }`}
      >
        <div className="max-w-[820px] mx-auto">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6E6E78] hover:text-[#33333B] mb-6 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            All PDF tools
          </button>

          <div className="text-center">
            <div className="inline-flex justify-center mb-3">
              <ToolIcon toolId={tool.id} bg={tool.iconBg} accent={tool.iconAccent} size={48} />
            </div>
            <h1 className="text-[32px] sm:text-[40px] font-bold text-[#33333B] tracking-tight">
              {tool.title}
            </h1>
            <p className="mt-2.5 text-[16px] sm:text-[18px] text-[#565660] max-w-[650px] mx-auto">
              {tool.description}
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept={tool.accept}
              multiple={Boolean(tool.multiple)}
              onChange={(e) => {
                const picked = Array.from(e.target.files || []);
                void handleIncomingFiles(picked);
                e.target.value = '';
              }}
              className="hidden"
            />

            <div className="mt-9 flex flex-col items-center gap-3">
              <button
                type="button"
                disabled={isLoadingFiles}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-3 px-12 py-5 bg-[#E5322D] hover:bg-[#C92420] text-white font-bold text-[20px] rounded-xl shadow-[0_6px_20px_rgba(229,50,45,0.28)] transition-all cursor-pointer disabled:opacity-60"
              >
                {isLoadingFiles ? (
                  <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="w-6 h-6" aria-hidden="true" />
                )}
                <span>{isLoadingFiles ? 'Loading file...' : tool.selectLabel}</span>
              </button>

              <p className="text-sm text-[#6E6E78]">
                {tool.multiple ? 'or drop files here' : 'or drop file here'}
              </p>

              <button
                type="button"
                onClick={() => void handleLoadSample()}
                className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#DCDCE4] hover:border-[#33333B] text-sm font-semibold text-[#33333B] cursor-pointer transition-colors"
              >
                <Sparkles className="w-4 h-4 text-[#E5322D]" aria-hidden="true" />
                <span>
                  {tool.id === 'merge-pdf' || tool.id === 'compare-pdf'
                    ? 'Load 2 sample PDFs'
                    : isImageInputTool
                      ? 'Load sample images'
                      : 'Load sample PDF'}
                </span>
              </button>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mt-6 max-w-md mx-auto flex items-center gap-2 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-[#C92420] text-left"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>
        </div>
      </main>
    );
  }

  // 3. CONFIGURED WORKSPACE STATE (Left Preview/Editor + Right Action Sidebar)
  return (
    <main className="min-h-[calc(100vh-60px)] flex flex-col lg:flex-row bg-[#F5F5FA]">
      {/* Left Interactive Canvas / Preview */}
      <section className="flex-1 p-5 sm:p-8 overflow-y-auto">
        <div className="max-w-[960px] mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6E6E78] hover:text-[#33333B] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> All PDF tools
            </button>

            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept={tool.accept}
                multiple={Boolean(tool.multiple)}
                onChange={(e) => {
                  const picked = Array.from(e.target.files || []);
                  void handleIncomingFiles(picked);
                  e.target.value = '';
                }}
                className="hidden"
              />
              {(tool.multiple || pdfFiles.length > 0) && !isTextSourceTool && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#DCDCE4] hover:border-[#33333B] text-xs font-semibold text-[#33333B] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {tool.multiple ? 'Add more files' : 'Replace file'}
                </button>
              )}
            </div>
          </div>

          {/* Merge PDF & Workflow File Cards */}
          {(tool.id === 'merge-pdf' || tool.id === 'create-workflow' || tool.id === 'compare-pdf') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {pdfFiles.map((item, idx) => (
                <div
                  key={item.id}
                  className="bg-white rounded-xl border border-[#E4E4EC] p-4 flex flex-col justify-between shadow-xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-bold text-[#6E6E78] tabular-nums">
                        {tool.id === 'compare-pdf'
                          ? idx === 0
                            ? 'Original (A)'
                            : 'Revised (B)'
                          : `File #${idx + 1}`}
                      </span>
                      <div className="flex items-center gap-1">
                        {idx > 0 && (
                          <button
                            type="button"
                            aria-label={`Move ${item.name} up`}
                            onClick={() => {
                              const copy = [...pdfFiles];
                              [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                              setPdfFiles(copy);
                            }}
                            className="p-1 rounded hover:bg-[#F5F5FA] text-[#6E6E78] cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {idx < pdfFiles.length - 1 && (
                          <button
                            type="button"
                            aria-label={`Move ${item.name} down`}
                            onClick={() => {
                              const copy = [...pdfFiles];
                              [copy[idx + 1], copy[idx]] = [copy[idx], copy[idx + 1]];
                              setPdfFiles(copy);
                            }}
                            className="p-1 rounded hover:bg-[#F5F5FA] text-[#6E6E78] cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`Remove ${item.name}`}
                          onClick={() => setPdfFiles(pdfFiles.filter((f) => f.id !== item.id))}
                          className="p-1 rounded hover:bg-red-50 text-[#E5322D] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="h-44 rounded-lg bg-[#F5F5FA] border border-[#EAEAEF] flex flex-col items-center justify-center p-2 text-center overflow-hidden">
                      {item.firstPageThumbUrl ? (
                        <img
                          src={item.firstPageThumbUrl}
                          alt={item.name}
                          className="max-h-full max-w-full object-contain shadow-xs rounded"
                        />
                      ) : (
                        <>
                          <FileText className="w-9 h-9 text-[#E5322D] mb-2" />
                          <div className="text-xs font-semibold text-[#33333B] line-clamp-2 break-all">
                            {item.name}
                          </div>
                        </>
                      )}
                    </div>
                    <div className="mt-2.5 text-xs font-semibold text-[#33333B] truncate">
                      {item.name}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-[#6E6E78] tabular-nums">
                    <span>{item.pageCount} pages</span>
                    <span>{formatBytes(item.size)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Image Input Preview Grid (JPG to PDF / Scan to PDF) */}
          {isImageInputTool && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {imageFiles.map((img, idx) => (
                <div
                  key={img.id}
                  className="bg-white rounded-xl border border-[#E4E4EC] p-3 flex flex-col shadow-xs"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-[#6E6E78] tabular-nums">
                      Image {idx + 1}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${img.file.name}`}
                      onClick={() => setImageFiles(imageFiles.filter((x) => x.id !== img.id))}
                      className="p-1 rounded hover:bg-red-50 text-[#E5322D] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <img
                    src={img.previewUrl}
                    alt={img.file.name}
                    className={`w-full h-44 object-contain bg-[#FAFAFD] rounded-lg border border-[#EAEAEF] ${
                      tool.id === 'scan-to-pdf' ? 'grayscale contrast-125' : ''
                    }`}
                  />
                  <div className="mt-2 text-xs text-[#33333B] truncate">{img.file.name}</div>
                </div>
              ))}
            </div>
          )}

          {/* Text / HTML / Office-to-PDF Editor */}
          {isTextSourceTool && (
            <div className="bg-white rounded-xl border border-[#E4E4EC] p-5 space-y-4">
              <div>
                <label htmlFor="doc-title-input" className="block text-xs font-bold text-[#6E6E78] mb-1">
                  Document Title
                </label>
                <input
                  id="doc-title-input"
                  type="text"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCDCE4] text-sm font-medium"
                />
              </div>
              <div>
                <label htmlFor="doc-body-input" className="block text-xs font-bold text-[#6E6E78] mb-1">
                  {tool.id === 'html-to-pdf'
                    ? 'HTML Markup'
                    : tool.id === 'excel-to-pdf'
                      ? 'CSV / Spreadsheet Content'
                      : 'Document Content'}
                </label>
                <textarea
                  id="doc-body-input"
                  rows={14}
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-lg border border-[#DCDCE4] font-mono text-xs leading-relaxed focus:border-[#E5322D] focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Rotate PDF Grid */}
          {tool.id === 'rotate-pdf' && thumbnails.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {thumbnails.map((thumb, idx) => {
                const rot = pageRotations[idx] || 0;
                return (
                  <div
                    key={thumb.pageNumber}
                    className="bg-white rounded-xl border border-[#E4E4EC] p-3 flex flex-col items-center shadow-xs"
                  >
                    <div className="w-full h-48 bg-[#FAFAFD] rounded-lg flex items-center justify-center overflow-hidden p-2">
                      <img
                        src={thumb.dataUrl}
                        alt={`Page ${thumb.pageNumber}`}
                        style={{transform: `rotate(${rot}deg)`}}
                        className="max-h-full max-w-full object-contain transition-transform duration-150 shadow-xs"
                      />
                    </div>
                    <div className="mt-3 w-full flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#6E6E78] tabular-nums">
                        Page {thumb.pageNumber} ({rot}°)
                      </span>
                      <button
                        type="button"
                        aria-label={`Rotate page ${thumb.pageNumber} right`}
                        onClick={() => {
                          const next = [...pageRotations];
                          next[idx] = normalizeRotation((next[idx] || 0) + 90);
                          setPageRotations(next);
                        }}
                        className="p-1.5 rounded-lg bg-[#F5F5FA] hover:bg-[#EAEAEF] text-[#33333B] cursor-pointer"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Organize PDF Grid */}
          {tool.id === 'organize-pdf' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#33333B]">
                  {organizePlan.length} pages in output
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setOrganizePlan([
                      ...organizePlan,
                      {
                        uid: `blank-${Date.now()}`,
                        sourceIndex: -1,
                        label: 'Blank Page',
                        rotation: 0,
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#DCDCE4] rounded-lg text-xs font-semibold text-[#33333B] hover:border-[#33333B] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add blank page
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {organizePlan.map((item, idx) => (
                  <div
                    key={item.uid}
                    className="bg-white rounded-xl border border-[#E4E4EC] p-3 flex flex-col shadow-xs"
                  >
                    <div className="h-44 bg-[#FAFAFD] rounded-lg flex items-center justify-center overflow-hidden p-2">
                      {item.thumbUrl ? (
                        <img
                          src={item.thumbUrl}
                          alt={item.label}
                          style={{transform: `rotate(${item.rotation}deg)`}}
                          className="max-h-full max-w-full object-contain transition-transform"
                        />
                      ) : (
                        <span className="text-xs font-medium text-[#6E6E78]">Blank A4 Page</span>
                      )}
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#33333B] truncate">
                        #{idx + 1} · {item.label}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Rotate ${item.label}`}
                          onClick={() => {
                            const next = [...organizePlan];
                            next[idx] = {
                              ...next[idx],
                              rotation: normalizeRotation(next[idx].rotation + 90),
                            };
                            setOrganizePlan(next);
                          }}
                          className="p-1 rounded hover:bg-[#F5F5FA] text-[#33333B] cursor-pointer"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${item.label}`}
                          onClick={() =>
                            setOrganizePlan(organizePlan.filter((p) => p.uid !== item.uid))
                          }
                          className="p-1 rounded hover:bg-red-50 text-[#E5322D] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Interactive Canvas for Edit / Sign / Redact / Forms */}
          {(tool.id === 'edit-pdf' ||
            tool.id === 'sign-pdf' ||
            tool.id === 'redact-pdf' ||
            tool.id === 'pdf-forms') && (
            <InteractivePageCanvas
              toolId={tool.id}
              thumbnails={thumbnails}
              overlays={overlays}
              onChangeOverlays={setOverlays}
            />
          )}

          {/* Watermark / Page Numbers / Crop Live Visual Preview */}
          {(tool.id === 'watermark-pdf' || tool.id === 'page-numbers' || tool.id === 'crop-pdf') &&
            pdfFiles[0] && (
              <div className="flex justify-center">
                <div className="relative bg-white shadow-lg border border-[#DCDCE4] max-w-[480px] w-full overflow-hidden">
                  {thumbnails[0] ? (
                    <img
                      src={thumbnails[0].dataUrl}
                      alt="Document live preview"
                      className="w-full h-auto block"
                    />
                  ) : (
                    <div className="aspect-[595/842] w-full bg-white flex flex-col items-center justify-center p-8 text-center">
                      <FileText className="w-12 h-12 text-[#E5322D] mb-3" />
                      <div className="text-sm font-bold text-[#33333B]">{pdfFiles[0].name}</div>
                      <div className="text-xs text-[#6E6E78] mt-1">
                        {pdfFiles[0].pageCount} pages · {formatBytes(pdfFiles[0].size)}
                      </div>
                    </div>
                  )}
                  {tool.id === 'watermark-pdf' && (
                    <div
                      style={{
                        opacity: wmOpacity,
                        color: wmColor,
                        transform: `rotate(${-wmRotation}deg)`,
                      }}
                      className={`pointer-events-none absolute inset-0 flex p-8 font-bold ${
                        wmPosition.startsWith('top')
                          ? 'items-start'
                          : wmPosition.startsWith('bottom')
                            ? 'items-end'
                            : 'items-center'
                      } ${
                        wmPosition.endsWith('left')
                          ? 'justify-start'
                          : wmPosition.endsWith('right')
                            ? 'justify-end'
                            : 'justify-center'
                      }`}
                    >
                      <span style={{fontSize: `${Math.max(16, wmFontSize * 0.65)}px`}}>
                        {wmText || 'CONFIDENTIAL'}
                      </span>
                    </div>
                  )}
                  {tool.id === 'page-numbers' && (
                    <div
                      className={`pointer-events-none absolute inset-0 flex p-5 text-xs font-semibold text-[#33333B] ${
                        pnPosition.startsWith('top')
                          ? 'items-start'
                          : pnPosition.startsWith('bottom')
                            ? 'items-end'
                            : 'items-center'
                      } ${
                        pnPosition.endsWith('left')
                          ? 'justify-start'
                          : pnPosition.endsWith('right')
                            ? 'justify-end'
                            : 'justify-center'
                      }`}
                    >
                      <span>{pnStartFrom}</span>
                    </div>
                  )}
                  {tool.id === 'crop-pdf' && (
                    <div
                      style={{
                        top: `${cropMargins.top}%`,
                        right: `${cropMargins.right}%`,
                        bottom: `${cropMargins.bottom}%`,
                        left: `${cropMargins.left}%`,
                      }}
                      className="pointer-events-none absolute border-2 border-dashed border-[#E5322D] bg-[#E5322D]/5 shadow-[0_0_0_999px_rgba(0,0,0,0.32)]"
                    />
                  )}
                </div>
              </div>
            )}

          {/* Standard Thumbnails Preview for Split / Compress / Convert / Security / AI */}
          {![
            'merge-pdf',
            'create-workflow',
            'compare-pdf',
            'jpg-to-pdf',
            'scan-to-pdf',
            'rotate-pdf',
            'organize-pdf',
            'edit-pdf',
            'sign-pdf',
            'redact-pdf',
            'pdf-forms',
            'watermark-pdf',
            'page-numbers',
            'crop-pdf',
          ].includes(tool.id) &&
            !isTextSourceTool &&
            thumbnails.length > 0 && (
              <div>
                <div className="mb-4 flex items-center justify-between text-sm text-[#4E4E58]">
                  <span className="font-semibold text-[#33333B]">{pdfFiles[0]?.name}</span>
                  <span className="tabular-nums font-mono text-xs">
                    {pdfFiles[0]?.pageCount} pages · {formatBytes(pdfFiles[0]?.size || 0)}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {thumbnails.map((thumb) => {
                    const isSelectedSplit =
                      tool.id === 'split-pdf' &&
                      (splitMode === 'extract-all' ||
                        splitPreviewValidation?.pages.includes(thumb.pageNumber));
                    return (
                      <div
                        key={thumb.pageNumber}
                        className={`bg-white rounded-xl p-2.5 border transition-all ${
                          isSelectedSplit
                            ? 'border-[#E5322D] ring-2 ring-[#E5322D]/20'
                            : 'border-[#E4E4EC]'
                        }`}
                      >
                        <img
                          src={thumb.dataUrl}
                          alt={`Page ${thumb.pageNumber}`}
                          className="w-full h-44 object-contain bg-[#FAFAFD] rounded"
                        />
                        <div className="mt-2 text-center text-xs font-semibold text-[#6E6E78] tabular-nums">
                          Page {thumb.pageNumber}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
        </div>
      </section>

      {/* Right iLovePDF Configuration Sidebar */}
      <aside className="w-full lg:w-[360px] xl:w-[380px] bg-white border-t lg:border-t-0 lg:border-l border-[#E4E4EC] p-6 flex flex-col justify-between shrink-0">
        <div>
          <div className="flex items-center gap-3 pb-4 border-b border-[#EAEAEF]">
            <ToolIcon toolId={tool.id} bg={tool.iconBg} accent={tool.iconAccent} size={32} />
            <h1 className="text-[20px] font-bold text-[#33333B]">{tool.title}</h1>
          </div>

          <div className="mt-5 space-y-5 text-sm">
            {tool.id === 'split-pdf' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSplitMode('ranges')}
                    className={`py-2.5 px-3 rounded-lg border text-xs font-bold cursor-pointer ${
                      splitMode === 'ranges'
                        ? 'border-[#E5322D] bg-[#FFF5F5] text-[#E5322D]'
                        : 'border-[#DCDCE4] text-[#33333B]'
                    }`}
                  >
                    Split by range
                  </button>
                  <button
                    type="button"
                    onClick={() => setSplitMode('extract-all')}
                    className={`py-2.5 px-3 rounded-lg border text-xs font-bold cursor-pointer ${
                      splitMode === 'extract-all'
                        ? 'border-[#E5322D] bg-[#FFF5F5] text-[#E5322D]'
                        : 'border-[#DCDCE4] text-[#33333B]'
                    }`}
                  >
                    Extract all pages
                  </button>
                </div>

                {splitMode === 'ranges' && (
                  <div>
                    <label htmlFor="split-range-input" className="block text-xs font-bold text-[#6E6E78] mb-1.5">
                      Pages or ranges (e.g. 1-2, 4)
                    </label>
                    <input
                      id="split-range-input"
                      type="text"
                      value={splitRangeStr}
                      onChange={(e) => setSplitRangeStr(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCDCE4] font-mono text-sm focus:border-[#E5322D] focus:outline-none"
                    />
                    {splitPreviewValidation?.error && (
                      <p className="mt-1.5 text-xs text-[#E5322D] font-medium">
                        {splitPreviewValidation.error}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {tool.id === 'compress-pdf' && (
              <div className="space-y-2.5">
                {[
                  {
                    id: 'extreme' as const,
                    title: 'Extreme Compression',
                    desc: 'Less quality, high compression',
                  },
                  {
                    id: 'recommended' as const,
                    title: 'Recommended Compression',
                    desc: 'Good quality, good compression',
                  },
                  {
                    id: 'less' as const,
                    title: 'Less Compression',
                    desc: 'High quality, less compression',
                  },
                ].map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setCompressLevel(tier.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                      compressLevel === tier.id
                        ? 'border-[#E5322D] bg-[#FFF5F5]'
                        : 'border-[#DCDCE4] hover:border-[#33333B]'
                    }`}
                  >
                    <div className="text-sm font-bold text-[#33333B]">{tier.title}</div>
                    <div className="text-xs text-[#6E6E78] mt-0.5">{tier.desc}</div>
                  </button>
                ))}
              </div>
            )}

            {tool.id === 'rotate-pdf' && (
              <div className="space-y-3">
                <p className="text-xs text-[#6E6E78]">
                  Rotate all pages together or rotate individual pages on the left grid.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setPageRotations(pageRotations.map((r) => normalizeRotation(r + 90)))
                    }
                    className="py-2.5 px-3 rounded-lg border border-[#DCDCE4] hover:border-[#33333B] text-xs font-bold text-[#33333B] cursor-pointer"
                  >
                    Rotate All +90°
                  </button>
                  <button
                    type="button"
                    onClick={() => setPageRotations(pageRotations.map(() => 0))}
                    className="py-2.5 px-3 rounded-lg border border-[#DCDCE4] hover:border-[#33333B] text-xs font-bold text-[#33333B] cursor-pointer"
                  >
                    Reset All
                  </button>
                </div>
              </div>
            )}

            {tool.id === 'watermark-pdf' && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="wm-text" className="block text-xs font-bold text-[#6E6E78] mb-1">
                    Watermark Text
                  </label>
                  <input
                    id="wm-text"
                    type="text"
                    value={wmText}
                    onChange={(e) => setWmText(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DCDCE4] text-sm"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#6E6E78]">Position</span>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#33333B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={wmMosaic}
                      onChange={(e) => setWmMosaic(e.target.checked)}
                    />
                    Mosaic (Tile)
                  </label>
                </div>
                {!wmMosaic && (
                  <div className="grid grid-cols-3 gap-1.5 w-28">
                    {GRID_POSITIONS.map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        aria-label={`Position ${pos}`}
                        onClick={() => setWmPosition(pos)}
                        className={`h-7 rounded border cursor-pointer ${
                          wmPosition === pos
                            ? 'bg-[#E5322D] border-[#E5322D]'
                            : 'bg-[#F5F5FA] border-[#DCDCE4]'
                        }`}
                      />
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="wm-opacity" className="block text-xs font-bold text-[#6E6E78] mb-1">
                      Opacity ({Math.round(wmOpacity * 100)}%)
                    </label>
                    <input
                      id="wm-opacity"
                      type="range"
                      min="0.1"
                      max="1"
                      step="0.05"
                      value={wmOpacity}
                      onChange={(e) => setWmOpacity(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label htmlFor="wm-rot" className="block text-xs font-bold text-[#6E6E78] mb-1">
                      Rotation ({wmRotation}°)
                    </label>
                    <input
                      id="wm-rot"
                      type="range"
                      min="-90"
                      max="90"
                      step="5"
                      value={wmRotation}
                      onChange={(e) => setWmRotation(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <label htmlFor="wm-size" className="text-xs font-bold text-[#6E6E78]">
                    Font size ({wmFontSize}pt)
                  </label>
                  <input
                    id="wm-size"
                    type="number"
                    min={14}
                    max={96}
                    value={wmFontSize}
                    onChange={(e) => setWmFontSize(Number(e.target.value))}
                    className="w-20 px-2 py-1 border border-[#DCDCE4] rounded text-xs"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#6E6E78]">Color</span>
                  <input
                    type="color"
                    aria-label="Watermark color"
                    value={wmColor}
                    onChange={(e) => setWmColor(e.target.value)}
                    className="w-8 h-8 rounded cursor-pointer border border-[#DCDCE4]"
                  />
                </div>
              </div>
            )}

            {tool.id === 'page-numbers' && (
              <div className="space-y-4">
                <div>
                  <span className="block text-xs font-bold text-[#6E6E78] mb-2">Position</span>
                  <div className="grid grid-cols-3 gap-1.5 w-28">
                    {GRID_POSITIONS.map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        aria-label={`Page number position ${pos}`}
                        onClick={() => setPnPosition(pos)}
                        className={`h-7 rounded border cursor-pointer ${
                          pnPosition === pos
                            ? 'bg-[#E5322D] border-[#E5322D]'
                            : 'bg-[#F5F5FA] border-[#DCDCE4]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="pn-format" className="block text-xs font-bold text-[#6E6E78] mb-1">
                    Text Format
                  </label>
                  <select
                    id="pn-format"
                    value={pnTemplate}
                    onChange={(e) =>
                      setPnTemplate(e.target.value as 'number' | 'slash' | 'of' | 'page-of')
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#DCDCE4] text-sm"
                  >
                    <option value="number">1, 2, 3...</option>
                    <option value="slash">1 / 3</option>
                    <option value="of">1 of 3</option>
                    <option value="page-of">Page 1 of 3</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="pn-start" className="block text-xs font-bold text-[#6E6E78] mb-1">
                      Start from
                    </label>
                    <input
                      id="pn-start"
                      type="number"
                      min={1}
                      value={pnStartFrom}
                      onChange={(e) => setPnStartFrom(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3 py-2 rounded-lg border border-[#DCDCE4] text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="pn-font" className="block text-xs font-bold text-[#6E6E78] mb-1">
                      Font size
                    </label>
                    <input
                      id="pn-font"
                      type="number"
                      min={8}
                      max={32}
                      value={pnFontSize}
                      onChange={(e) => setPnFontSize(Math.max(8, Number(e.target.value)))}
                      className="w-full px-3 py-2 rounded-lg border border-[#DCDCE4] text-sm"
                    />
                  </div>
                </div>
              </div>
            )}

            {tool.id === 'crop-pdf' && (
              <div className="space-y-3">
                {(['top', 'right', 'bottom', 'left'] as const).map((side) => (
                  <div key={side}>
                    <div className="flex justify-between text-xs font-bold text-[#6E6E78] mb-1">
                      <span className="capitalize">{side} margin</span>
                      <span className="tabular-nums">{cropMargins[side]}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={35}
                      value={cropMargins[side]}
                      onChange={(e) =>
                        setCropMargins({...cropMargins, [side]: Number(e.target.value)})
                      }
                      className="w-full"
                    />
                  </div>
                ))}
              </div>
            )}

            {tool.id === 'pdf-to-jpg' && (
              <div className="space-y-2.5">
                {[
                  {id: 'high' as const, label: 'High quality (2x DPI)'},
                  {id: 'standard' as const, label: 'Standard quality (Compact)'},
                ].map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setJpgQuality(q.id)}
                    className={`w-full text-left p-3 rounded-xl border text-sm font-semibold cursor-pointer ${
                      jpgQuality === q.id
                        ? 'border-[#E5322D] bg-[#FFF5F5] text-[#E5322D]'
                        : 'border-[#DCDCE4] text-[#33333B]'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            )}

            {isImageInputTool && (
              <div className="space-y-4">
                <div>
                  <span className="block text-xs font-bold text-[#6E6E78] mb-1.5">
                    Page Orientation
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(['portrait', 'landscape'] as const).map((o) => (
                      <button
                        key={o}
                        type="button"
                        onClick={() => setImgOrientation(o)}
                        className={`py-2 px-3 rounded-lg border text-xs font-bold capitalize cursor-pointer ${
                          imgOrientation === o
                            ? 'border-[#E5322D] bg-[#FFF5F5] text-[#E5322D]'
                            : 'border-[#DCDCE4] text-[#33333B]'
                        }`}
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="block text-xs font-bold text-[#6E6E78] mb-1.5">Margin</span>
                  <div className="grid grid-cols-3 gap-2">
                    {(['none', 'small', 'big'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setImgMargin(m)}
                        className={`py-2 px-2 rounded-lg border text-xs font-bold capitalize cursor-pointer ${
                          imgMargin === m
                            ? 'border-[#E5322D] bg-[#FFF5F5] text-[#E5322D]'
                            : 'border-[#DCDCE4] text-[#33333B]'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tool.id === 'protect-pdf' && (
              <div>
                <label htmlFor="protect-pw" className="block text-xs font-bold text-[#6E6E78] mb-1.5">
                  Set PDF Password (min 4 characters)
                </label>
                <input
                  id="protect-pw"
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter strong password"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCDCE4] text-sm"
                />
              </div>
            )}

            {tool.id === 'ai-summarizer' && (
              <div>
                <span className="block text-xs font-bold text-[#6E6E78] mb-2">Summary Style</span>
                <div className="space-y-2">
                  {[
                    {id: 'concise' as const, label: 'Concise Executive Summary'},
                    {id: 'bullets' as const, label: 'Key Takeaways & Bullets'},
                    {id: 'detailed' as const, label: 'Detailed Section Breakdown'},
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAiSummaryLength(opt.id)}
                      className={`w-full text-left p-3 rounded-xl border text-xs font-bold cursor-pointer ${
                        aiSummaryLength === opt.id
                          ? 'border-[#6A4CE5] bg-violet-50 text-[#5034C2]'
                          : 'border-[#DCDCE4] text-[#33333B]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tool.id === 'translate-pdf' && (
              <div>
                <label htmlFor="translate-lang" className="block text-xs font-bold text-[#6E6E78] mb-1.5">
                  Target Language
                </label>
                <select
                  id="translate-lang"
                  value={translateLang}
                  onChange={(e) => setTranslateLang(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#DCDCE4] text-sm"
                >
                  <option value="Spanish">Spanish</option>
                  <option value="French">French</option>
                  <option value="German">German</option>
                  <option value="Italian">Italian</option>
                  <option value="Portuguese">Portuguese</option>
                  <option value="Japanese">Japanese</option>
                  <option value="Chinese (Simplified)">Chinese (Simplified)</option>
                </select>
              </div>
            )}

            {tool.id === 'create-workflow' && (
              <div className="space-y-3">
                <div className="text-xs font-bold text-[#6E6E78]">
                  Automated Pipeline Steps ({workflowSteps.length})
                </div>
                <div className="space-y-2">
                  {workflowSteps.map((step, idx) => (
                    <div
                      key={step.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-[#DCDCE4] bg-[#FAFAFD]"
                    >
                      <span className="text-xs font-semibold text-[#33333B]">
                        {idx + 1}. {step.label}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove step ${step.label}`}
                        onClick={() =>
                          setWorkflowSteps(workflowSteps.filter((s) => s.id !== step.id))
                        }
                        className="text-[#E5322D] p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="pt-2">
                  <label htmlFor="add-wf-step" className="block text-xs font-bold text-[#6E6E78] mb-1">
                    Add step
                  </label>
                  <select
                    id="add-wf-step"
                    defaultValue=""
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) return;
                      const labelMap: Record<string, string> = {
                        'watermark-pdf': 'Add Watermark',
                        'page-numbers': 'Add Page Numbers',
                        'compress-pdf': 'Compress PDF',
                        'rotate-pdf': 'Rotate +90°',
                        'pdf-to-pdfa': 'Convert to PDF/A',
                      };
                      setWorkflowSteps([
                        ...workflowSteps,
                        {id: `step-${Date.now()}`, toolId: val, label: labelMap[val] || val},
                      ]);
                      e.target.value = '';
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#DCDCE4] text-xs"
                  >
                    <option value="">+ Select a tool step...</option>
                    <option value="watermark-pdf">Add Watermark</option>
                    <option value="page-numbers">Add Page Numbers</option>
                    <option value="compress-pdf">Compress PDF</option>
                    <option value="rotate-pdf">Rotate +90°</option>
                    <option value="pdf-to-pdfa">Convert to PDF/A</option>
                  </select>
                </div>
              </div>
            )}

            {(tool.id === 'merge-pdf' ||
              tool.id === 'pdf-to-word' ||
              tool.id === 'pdf-to-powerpoint' ||
              tool.id === 'pdf-to-excel' ||
              tool.id === 'pdf-to-markdown' ||
              tool.id === 'ocr-pdf' ||
              tool.id === 'unlock-pdf' ||
              tool.id === 'repair-pdf' ||
              tool.id === 'pdf-to-pdfa' ||
              tool.id === 'compare-pdf') && (
              <p className="text-sm text-[#6E6E78] leading-relaxed">
                {tool.description} Click the button below when you are ready to process your
                document.
              </p>
            )}
          </div>
        </div>

        <div className="pt-6 mt-6 border-t border-[#EAEAEF]">
          {errorMsg && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-[#C92420]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="button"
            disabled={isProcessing}
            onClick={() => void handleRunProcess()}
            className="w-full py-4 px-6 bg-[#E5322D] hover:bg-[#C92420] text-white font-bold text-[17px] rounded-xl shadow-[0_4px_14px_rgba(229,50,45,0.28)] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {isProcessing && <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />}
            <span>{isProcessing ? 'Processing...' : tool.ctaLabel}</span>
          </button>
        </div>
      </aside>
    </main>
  );
};
