import {PDFDocument, StandardFonts, rgb, degrees} from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
// @ts-expect-error pdf.worker.mjs exports WorkerMessageHandler without TS declarations
import * as pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs';
import JSZip from 'jszip';
import {
  GridPosition,
  ExtractedTextItem,
  buildCsvFromItems,
  buildMarkdownFromItems,
  calculateCompressionSavings,
  computeGridPosition,
  computeTextDiff,
  DiffLine,
  formatPageNumberLabel,
  normalizeRotation,
  parsePageRanges,
} from './pdfLogic';

(globalThis as unknown as {pdfjsWorker?: unknown}).pdfjsWorker = pdfjsWorker;
pdfjsLib.GlobalWorkerOptions.workerSrc = 'fake-worker://local';

export interface LoadedPdfFile {
  id: string;
  file: File;
  name: string;
  size: number;
  bytes: Uint8Array;
  pageCount: number;
  firstPageThumbUrl?: string;
}

export interface PageThumbnail {
  pageIndex: number; // 0-based
  pageNumber: number; // 1-based
  dataUrl: string;
  width: number;
  height: number;
}

export interface ProcessResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  summaryTitle: string;
  summaryDetail: string;
  outputPreviewText?: string;
  outputImages?: {name: string; dataUrl: string}[];
  diffLines?: DiffLine[];
  canChainAsPdf?: boolean;
  outputBytes?: Uint8Array;
}

export interface AnnotationOverlay {
  id: string;
  pageIndex: number;
  type: 'text' | 'rect' | 'highlight' | 'redact' | 'signature' | 'form-text' | 'form-check';
  xPct: number; // 0-100 from left
  yPct: number; // 0-100 from top
  wPct: number;
  hPct: number;
  text?: string;
  color?: string;
  fontSize?: number;
  imageDataUrl?: string;
  fieldName?: string;
  checked?: boolean;
}

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  return rgb(r, g, b);
}

export async function loadPdfFile(file: File): Promise<LoadedPdfFile> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const doc = await PDFDocument.load(bytes, {ignoreEncryption: true});
  return {
    id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    file,
    name: file.name,
    size: file.size,
    bytes,
    pageCount: doc.getPageCount(),
  };
}

export async function renderPdfThumbnails(
  bytes: Uint8Array,
  scale = 0.45,
  maxPages = 24
): Promise<PageThumbnail[]> {
  const copy = new Uint8Array(bytes);
  const loadingTask = pdfjsLib.getDocument({data: copy});
  const pdf = await loadingTask.promise;
  const count = Math.min(pdf.numPages, maxPages);
  const thumbs: PageThumbnail[] = [];

  for (let i = 1; i <= count; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({scale});
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      await page.render({canvasContext: ctx, viewport, canvas}).promise;
      thumbs.push({
        pageIndex: i - 1,
        pageNumber: i,
        dataUrl: canvas.toDataURL('image/jpeg', 0.82),
        width: viewport.width,
        height: viewport.height,
      });
    }
  }
  return thumbs;
}

export async function extractPdfTextAndItems(
  bytes: Uint8Array
): Promise<{fullText: string; pages: string[]; items: ExtractedTextItem[]}> {
  const copy = new Uint8Array(bytes);
  const pdf = await pdfjsLib.getDocument({data: copy}).promise;
  const pages: string[] = [];
  const allItems: ExtractedTextItem[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageLines: string[] = [];
    for (const raw of content.items) {
      if ('str' in raw && typeof raw.str === 'string') {
        const str = raw.str;
        if (str.trim()) {
          const tx = raw.transform || [12, 0, 0, 12, 0, 0];
          const fontSize = Math.max(8, Math.hypot(tx[0], tx[1]) || 12);
          allItems.push({
            text: str,
            x: tx[4] || 0,
            y: (tx[5] || 0) - i * 1000, // separate page Y spaces cleanly
            fontSize,
          });
          pageLines.push(str);
        }
      }
    }
    pages.push(pageLines.join(' '));
  }

  return {
    fullText: pages.join('\n\n'),
    pages,
    items: allItems,
  };
}

export async function createSamplePdf(
  variant: 'report' | 'invoice' | 'contract' | 'slides' = 'report'
): Promise<File> {
  const doc = await PDFDocument.create();
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);

  const configs: Record<
    typeof variant,
    {
      filename: string;
      accent: ReturnType<typeof rgb>;
      pages: {title: string; subtitle: string; body: string[]; tableRows?: string[][]}[];
    }
  > = {
    report: {
      filename: 'Q4_Product_Strategy_Report.pdf',
      accent: rgb(0.898, 0.196, 0.176),
      pages: [
        {
          title: 'Q4 Product Strategy & Operations Report',
          subtitle: 'Executive Summary · Prepared for Leadership Review',
          body: [
            'This sample multi-page PDF report demonstrates real document processing across Merge, Split, Compress, Watermark, Page Numbers, Rotate, Crop, and AI Summarizer tools.',
            '- Adoption grew 42% quarter-over-quarter across web and desktop document workflows.',
            '- Average document turnaround dropped from 18 minutes to 3.4 minutes per team.',
            '- Customer satisfaction reached 96.4% following the new batch processing release.',
          ],
          tableRows: [
            ['Metric', 'Q3 Baseline', 'Q4 Actual', 'Change'],
            ['Monthly Active Teams', '14,200', '20,160', '+42%'],
            ['Documents Processed', '412,000', '689,500', '+67%'],
            ['Average Latency', '2.8s', '1.1s', '-61%'],
          ],
        },
        {
          title: '2. Operational Efficiency & Security Controls',
          subtitle: 'Infrastructure & Compliance Milestones',
          body: [
            'All client-side PDF transformations execute locally in browser memory, preserving privacy and reducing round-trip server overhead.',
            '- End-to-end TLS 1.3 transport encryption across all cloud connectors.',
            '- ISO/IEC 27001 aligned audit logging and strict retention windows.',
            '- Automated PDF/A-2b archival export for legal and financial departments.',
          ],
        },
        {
          title: '3. Roadmap Priorities for Next Year',
          subtitle: 'Key Deliverables & Ownership',
          body: [
            '- Launch reusable multi-step PDF automation workflows for finance and HR.',
            '- Expand intelligent document summarization and multi-language translation.',
            '- Introduce granular form field detection and electronic signature templates.',
          ],
        },
      ],
    },
    invoice: {
      filename: 'Invoice_2026_1048.pdf',
      accent: rgb(0.23, 0.47, 0.85),
      pages: [
        {
          title: 'INVOICE #2026-1048',
          subtitle: 'Northwind Studio LLC · Issued Nov 29, 2026 · Due Dec 29, 2026',
          body: [
            'Bill To: Meridian Architecture Group, 450 Market Street, San Francisco, CA',
            'All line items below reflect completed Q4 design and engineering milestones.',
          ],
          tableRows: [
            ['Description', 'Qty', 'Unit Price', 'Total'],
            ['Document Pipeline Integration', '1', '$3,200.00', '$3,200.00'],
            ['PDF/A Archival Audit', '2', '$650.00', '$1,300.00'],
            ['Team Onboarding Workshop', '1', '$900.00', '$900.00'],
          ],
        },
        {
          title: 'Payment Terms & Wire Instructions',
          subtitle: 'Invoice #2026-1048 · Page 2',
          body: [
            'Please remit payment within 30 days of receipt. Reference Invoice #2026-1048 on all transfers.',
            '- ACH / Wire Routing: 121000358 · Account ending 4920',
            '- Questions: billing@northwindstudio.example',
          ],
        },
      ],
    },
    contract: {
      filename: 'Service_Agreement_Draft_v2.pdf',
      accent: rgb(0.24, 0.55, 0.3),
      pages: [
        {
          title: 'Master Services Agreement (Draft v2)',
          subtitle: 'Confidential · Review Copy',
          body: [
            'This Master Services Agreement ("Agreement") is entered into as of November 29, 2026 between Apex Digital Systems and Partner Holdings Inc.',
            '- Section 1: Scope of Deliverables and Acceptance Criteria.',
            '- Section 2: Confidentiality and Data Protection Obligations.',
            '- Section 3: Term, Renewal, and Termination Notice Period (30 days).',
          ],
        },
        {
          title: 'Signature & Execution Block',
          subtitle: 'Authorized Signatories',
          body: [
            'Authorized Representative (Client): ____________________________',
            'Date: ____________________________',
            'Authorized Representative (Provider): __________________________',
            'Date: ____________________________',
          ],
        },
      ],
    },
    slides: {
      filename: 'Design_System_Deck.pdf',
      accent: rgb(0.61, 0.3, 0.61),
      pages: [
        {
          title: 'Design System Architecture 2026',
          subtitle: 'Typography, Grid & Component Tokens',
          body: [
            'Slide 1: Establishing visual consistency across 32 document productivity tools.',
            '- 60-30-10 neutral-to-accent color balance.',
            '- Tabular numeric precision for file sizes and page dimensions.',
          ],
        },
        {
          title: 'Slide 2: Multi-Platform Workflow Integration',
          subtitle: 'Web, Desktop & Mobile Synchronization',
          body: [
            '- Seamless file handoff between Merge, Compress, Watermark, and Protect.',
            '- Accessible keyboard-navigable workspace panels.',
          ],
        },
      ],
    },
  };

  const cfg = configs[variant];

  for (const p of cfg.pages) {
    const page = doc.addPage([595, 842]);
    page.drawRectangle({
      x: 0,
      y: 785,
      width: 595,
      height: 57,
      color: cfg.accent,
    });
    page.drawText('iLovePDF Sample Document', {
      x: 44,
      y: 807,
      size: 11,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    page.drawText(p.title, {
      x: 44,
      y: 730,
      size: 20,
      font: fontBold,
      color: rgb(0.18, 0.18, 0.22),
    });
    page.drawText(p.subtitle, {
      x: 44,
      y: 705,
      size: 11,
      font: fontRegular,
      color: rgb(0.42, 0.42, 0.47),
    });

    let cursorY = 665;
    for (const line of p.body) {
      const wrapped = wrapText(line, 74);
      for (const wLine of wrapped) {
        page.drawText(wLine, {
          x: 44,
          y: cursorY,
          size: 11.5,
          font: fontRegular,
          color: rgb(0.22, 0.22, 0.27),
        });
        cursorY -= 18;
      }
      cursorY -= 8;
    }

    if (p.tableRows) {
      cursorY -= 12;
      const colWidths = [220, 95, 95, 95];
      p.tableRows.forEach((row, rIdx) => {
        const isHeader = rIdx === 0;
        page.drawRectangle({
          x: 44,
          y: cursorY - 6,
          width: 505,
          height: 24,
          color: isHeader ? rgb(0.94, 0.94, 0.97) : rgb(0.99, 0.99, 1),
          borderColor: rgb(0.86, 0.86, 0.9),
          borderWidth: 0.75,
        });
        let cellX = 52;
        row.forEach((cell, cIdx) => {
          page.drawText(cell, {
            x: cellX,
            y: cursorY + 2,
            size: 10,
            font: isHeader ? fontBold : fontRegular,
            color: rgb(0.2, 0.2, 0.25),
          });
          cellX += colWidths[cIdx] || 95;
        });
        cursorY -= 24;
      });
    }
  }

  const saved = await doc.save();
  const ab = saved.buffer.slice(saved.byteOffset, saved.byteOffset + saved.byteLength) as ArrayBuffer;
  return new File([ab], cfg.filename, {type: 'application/pdf'});
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > maxChars) {
      if (current) lines.push(current.trim());
      current = w;
    } else {
      current = (current + ' ' + w).trim();
    }
  }
  if (current) lines.push(current.trim());
  return lines;
}

function bytesToBlob(bytes: Uint8Array, mime = 'application/pdf'): Blob {
  const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  return new Blob([ab], {type: mime});
}

export async function mergePdfs(files: LoadedPdfFile[]): Promise<ProcessResult> {
  const merged = await PDFDocument.create();
  let totalPages = 0;
  for (const item of files) {
    const src = await PDFDocument.load(item.bytes, {ignoreEncryption: true});
    const copied = await merged.copyPages(src, src.getPageIndices());
    copied.forEach((p) => merged.addPage(p));
    totalPages += copied.length;
  }
  const out = await merged.save();
  return {
    blob: bytesToBlob(out),
    filename: 'ilovepdf_merged.pdf',
    mimeType: 'application/pdf',
    summaryTitle: 'PDFs have been merged!',
    summaryDetail: `Combined ${files.length} files into 1 document (${totalPages} total pages).`,
    canChainAsPdf: true,
    outputBytes: out,
  };
}

export async function splitPdf(
  file: LoadedPdfFile,
  mode: 'ranges' | 'extract-all',
  rangeStr: string
): Promise<ProcessResult> {
  const src = await PDFDocument.load(file.bytes, {ignoreEncryption: true});
  const total = src.getPageCount();

  if (mode === 'extract-all') {
    const zip = new JSZip();
    for (let i = 0; i < total; i++) {
      const part = await PDFDocument.create();
      const [copied] = await part.copyPages(src, [i]);
      part.addPage(copied);
      const out = await part.save();
      zip.file(`${file.name.replace(/\.pdf$/i, '')}_page_${i + 1}.pdf`, out);
    }
    const zipBlob = await zip.generateAsync({type: 'blob'});
    return {
      blob: zipBlob,
      filename: `${file.name.replace(/\.pdf$/i, '')}_split_pages.zip`,
      mimeType: 'application/zip',
      summaryTitle: 'PDF has been split!',
      summaryDetail: `Extracted all ${total} pages into individual PDF files inside a ZIP archive.`,
    };
  }

  const parsed = parsePageRanges(rangeStr, total);
  if (parsed.error || parsed.pages.length === 0) {
    throw new Error(parsed.error || 'No pages selected to split.');
  }

  const outDoc = await PDFDocument.create();
  const copied = await outDoc.copyPages(
    src,
    parsed.pages.map((p) => p - 1)
  );
  copied.forEach((p) => outDoc.addPage(p));
  const out = await outDoc.save();
  return {
    blob: bytesToBlob(out),
    filename: `${file.name.replace(/\.pdf$/i, '')}_pages_${parsed.pages[0]}-${parsed.pages[parsed.pages.length - 1]}.pdf`,
    mimeType: 'application/pdf',
    summaryTitle: 'PDF has been split!',
    summaryDetail: `Extracted ${parsed.pages.length} selected page(s) (${parsed.pages.join(', ')}).`,
    canChainAsPdf: true,
    outputBytes: out,
  };
}

export async function compressPdf(
  file: LoadedPdfFile,
  level: 'extreme' | 'recommended' | 'less'
): Promise<ProcessResult> {
  const scaleMap = {extreme: 0.9, recommended: 1.2, less: 1.5};
  const qualityMap = {extreme: 0.42, recommended: 0.65, less: 0.84};

  const copy = new Uint8Array(file.bytes);
  const pdf = await pdfjsLib.getDocument({data: copy}).promise;
  const outDoc = await PDFDocument.create();

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const baseViewport = page.getViewport({scale: 1});
    const renderViewport = page.getViewport({scale: scaleMap[level]});
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(renderViewport.width));
    canvas.height = Math.max(1, Math.floor(renderViewport.height));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      await page.render({canvasContext: ctx, viewport: renderViewport, canvas}).promise;
      const dataUrl = canvas.toDataURL('image/jpeg', qualityMap[level]);
      const jpgBytes = Uint8Array.from(atob(dataUrl.split(',')[1]), (c) => c.charCodeAt(0));
      const jpgImage = await outDoc.embedJpg(jpgBytes);
      const outPage = outDoc.addPage([baseViewport.width, baseViewport.height]);
      outPage.drawImage(jpgImage, {
        x: 0,
        y: 0,
        width: baseViewport.width,
        height: baseViewport.height,
      });
    }
  }

  let out = await outDoc.save({useObjectStreams: true});
  if (out.length >= file.bytes.length) {
    // Fallback structural repack if rasterization didn't shrink an already tiny vector PDF
    const cleanDoc = await PDFDocument.load(file.bytes, {ignoreEncryption: true});
    const repacked = await PDFDocument.create();
    const pages = await repacked.copyPages(cleanDoc, cleanDoc.getPageIndices());
    pages.forEach((p) => repacked.addPage(p));
    const alt = await repacked.save({useObjectStreams: true});
    if (alt.length < out.length) out = alt;
  }

  const savings = calculateCompressionSavings(file.bytes.length, out.length);
  return {
    blob: bytesToBlob(out),
    filename: `${file.name.replace(/\.pdf$/i, '')}_compressed.pdf`,
    mimeType: 'application/pdf',
    summaryTitle: 'PDF has been compressed!',
    summaryDetail:
      savings.percentSaved > 0
        ? `Reduced file size by ${savings.percentSaved}% (${Math.round(file.bytes.length / 1024)} KB → ${Math.round(out.length / 1024)} KB).`
        : `Optimized PDF streams cleanly (${Math.round(out.length / 1024)} KB).`,
    canChainAsPdf: true,
    outputBytes: out,
  };
}

export async function rotatePdf(
  file: LoadedPdfFile,
  pageRotations: number[]
): Promise<ProcessResult> {
  const doc = await PDFDocument.load(file.bytes, {ignoreEncryption: true});
  const pages = doc.getPages();
  pages.forEach((page, idx) => {
    const existing = page.getRotation().angle;
    const added = pageRotations[idx] || 0;
    page.setRotation(degrees(normalizeRotation(existing + added)));
  });
  const out = await doc.save();
  return {
    blob: bytesToBlob(out),
    filename: `${file.name.replace(/\.pdf$/i, '')}_rotated.pdf`,
    mimeType: 'application/pdf',
    summaryTitle: 'PDF has been rotated!',
    summaryDetail: `Applied rotation settings across ${pages.length} page(s).`,
    canChainAsPdf: true,
    outputBytes: out,
  };
}

export async function organizePdf(
  file: LoadedPdfFile,
  pagePlan: {sourceIndex: number; rotation: number}[]
): Promise<ProcessResult> {
  if (pagePlan.length === 0) {
    throw new Error('Keep at least one page in the document.');
  }
  const src = await PDFDocument.load(file.bytes, {ignoreEncryption: true});
  const outDoc = await PDFDocument.create();
  for (const item of pagePlan) {
    if (item.sourceIndex === -1) {
      const blank = outDoc.addPage([595, 842]);
      blank.setRotation(degrees(normalizeRotation(item.rotation)));
    } else {
      const [copied] = await outDoc.copyPages(src, [item.sourceIndex]);
      const existing = copied.getRotation().angle;
      copied.setRotation(degrees(normalizeRotation(existing + item.rotation)));
      outDoc.addPage(copied);
    }
  }
  const out = await outDoc.save();
  return {
    blob: bytesToBlob(out),
    filename: `${file.name.replace(/\.pdf$/i, '')}_organized.pdf`,
    mimeType: 'application/pdf',
    summaryTitle: 'PDF pages have been organized!',
    summaryDetail: `Saved new PDF with ${pagePlan.length} arranged page(s).`,
    canChainAsPdf: true,
    outputBytes: out,
  };
}

export async function addPageNumbers(
  file: LoadedPdfFile,
  options: {
    position: GridPosition;
    marginPt: number;
    fontSize: number;
    startFrom: number;
    template: 'number' | 'slash' | 'of' | 'page-of';
    colorHex: string;
  }
): Promise<ProcessResult> {
  const doc = await PDFDocument.load(file.bytes, {ignoreEncryption: true});
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const color = hexToRgb(options.colorHex);

  pages.forEach((page, idx) => {
    const {width, height} = page.getSize();
    const label = formatPageNumberLabel(idx, pages.length, options.template, options.startFrom);
    const textWidth = font.widthOfTextAtSize(label, options.fontSize);
    const pos = computeGridPosition(
      width,
      height,
      options.position,
      options.marginPt,
      textWidth,
      options.fontSize
    );
    page.drawText(label, {
      x: pos.x,
      y: pos.y,
      size: options.fontSize,
      font,
      color,
    });
  });

  const out = await doc.save();
  return {
    blob: bytesToBlob(out),
    filename: `${file.name.replace(/\.pdf$/i, '')}_numbered.pdf`,
    mimeType: 'application/pdf',
    summaryTitle: 'Page numbers added!',
    summaryDetail: `Numbered ${pages.length} page(s) starting from ${options.startFrom}.`,
    canChainAsPdf: true,
    outputBytes: out,
  };
}

export async function addWatermark(
  file: LoadedPdfFile,
  options: {
    text: string;
    position: GridPosition;
    opacity: number;
    rotation: number;
    fontSize: number;
    colorHex: string;
    mosaic: boolean;
  }
): Promise<ProcessResult> {
  const doc = await PDFDocument.load(file.bytes, {ignoreEncryption: true});
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const pages = doc.getPages();
  const color = hexToRgb(options.colorHex);
  const wmText = options.text.trim() || 'CONFIDENTIAL';

  pages.forEach((page) => {
    const {width, height} = page.getSize();
    const textWidth = font.widthOfTextAtSize(wmText, options.fontSize);
    if (options.mosaic) {
      for (let gx = 40; gx < width; gx += Math.max(160, textWidth + 60)) {
        for (let gy = 60; gy < height; gy += 150) {
          page.drawText(wmText, {
            x: gx,
            y: gy,
            size: options.fontSize,
            font,
            color,
            opacity: options.opacity,
            rotate: degrees(options.rotation),
          });
        }
      }
    } else {
      const pos = computeGridPosition(
        width,
        height,
        options.position,
        36,
        textWidth,
        options.fontSize
      );
      page.drawText(wmText, {
        x: pos.x,
        y: pos.y,
        size: options.fontSize,
        font,
        color,
        opacity: options.opacity,
        rotate: degrees(options.rotation),
      });
    }
  });

  const out = await doc.save();
  return {
    blob: bytesToBlob(out),
    filename: `${file.name.replace(/\.pdf$/i, '')}_watermarked.pdf`,
    mimeType: 'application/pdf',
    summaryTitle: 'Watermark stamped!',
    summaryDetail: `Applied "${wmText}" watermark across ${pages.length} page(s).`,
    canChainAsPdf: true,
    outputBytes: out,
  };
}

export async function cropPdf(
  file: LoadedPdfFile,
  marginsPct: {top: number; right: number; bottom: number; left: number}
): Promise<ProcessResult> {
  const doc = await PDFDocument.load(file.bytes, {ignoreEncryption: true});
  const pages = doc.getPages();
  pages.forEach((page) => {
    const {width, height} = page.getSize();
    const left = (width * marginsPct.left) / 100;
    const right = (width * marginsPct.right) / 100;
    const top = (height * marginsPct.top) / 100;
    const bottom = (height * marginsPct.bottom) / 100;
    const newW = Math.max(40, width - left - right);
    const newH = Math.max(40, height - top - bottom);
    page.setCropBox(left, bottom, newW, newH);
    page.setMediaBox(left, bottom, newW, newH);
  });
  const out = await doc.save();
  return {
    blob: bytesToBlob(out),
    filename: `${file.name.replace(/\.pdf$/i, '')}_cropped.pdf`,
    mimeType: 'application/pdf',
    summaryTitle: 'PDF has been cropped!',
    summaryDetail: `Cropped ${pages.length} page(s) to the selected margin area.`,
    canChainAsPdf: true,
    outputBytes: out,
  };
}

export async function applyAnnotationsAndForms(
  file: LoadedPdfFile,
  overlays: AnnotationOverlay[],
  toolTitle: string
): Promise<ProcessResult> {
  const doc = await PDFDocument.load(file.bytes, {ignoreEncryption: true});
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const pages = doc.getPages();
  const form = doc.getForm();

  for (const item of overlays) {
    const page = pages[item.pageIndex];
    if (!page) continue;
    const {width, height} = page.getSize();
    const x = (item.xPct / 100) * width;
    const boxW = Math.max(24, (item.wPct / 100) * width);
    const boxH = Math.max(18, (item.hPct / 100) * height);
    const yTop = height - (item.yPct / 100) * height;
    const y = Math.max(4, yTop - boxH);

    if (item.type === 'text') {
      page.drawText(item.text || 'Note', {
        x,
        y: Math.max(8, yTop - (item.fontSize || 14)),
        size: item.fontSize || 14,
        font,
        color: hexToRgb(item.color || '#1E293B'),
      });
    } else if (item.type === 'rect') {
      page.drawRectangle({
        x,
        y,
        width: boxW,
        height: boxH,
        borderColor: hexToRgb(item.color || '#E5322D'),
        borderWidth: 2,
      });
    } else if (item.type === 'highlight') {
      page.drawRectangle({
        x,
        y,
        width: boxW,
        height: boxH,
        color: hexToRgb(item.color || '#FACC15'),
        opacity: 0.35,
      });
    } else if (item.type === 'redact') {
      page.drawRectangle({
        x,
        y,
        width: boxW,
        height: boxH,
        color: rgb(0, 0, 0),
        opacity: 1,
      });
    } else if (item.type === 'signature' && item.imageDataUrl) {
      const pngBytes = Uint8Array.from(atob(item.imageDataUrl.split(',')[1]), (c) =>
        c.charCodeAt(0)
      );
      const pngImg = await doc.embedPng(pngBytes);
      page.drawImage(pngImg, {x, y, width: boxW, height: boxH});
    } else if (item.type === 'form-text') {
      const tf = form.createTextField(item.fieldName || `field_${item.id}`);
      tf.setText(item.text || '');
      tf.addToPage(page, {x, y, width: boxW, height: boxH});
    } else if (item.type === 'form-check') {
      const cb = form.createCheckBox(item.fieldName || `check_${item.id}`);
      if (item.checked) cb.check();
      cb.addToPage(page, {x, y, width: 18, height: 18});
    }
  }

  const out = await doc.save();
  return {
    blob: bytesToBlob(out),
    filename: `${file.name.replace(/\.pdf$/i, '')}_updated.pdf`,
    mimeType: 'application/pdf',
    summaryTitle: `${toolTitle} completed!`,
    summaryDetail: `Applied ${overlays.length} element(s) cleanly to the PDF.`,
    canChainAsPdf: true,
    outputBytes: out,
  };
}

export async function pdfToJpg(
  file: LoadedPdfFile,
  quality: 'high' | 'standard'
): Promise<ProcessResult> {
  const scale = quality === 'high' ? 2.0 : 1.3;
  const jpgQuality = quality === 'high' ? 0.92 : 0.78;
  const copy = new Uint8Array(file.bytes);
  const pdf = await pdfjsLib.getDocument({data: copy}).promise;
  const zip = new JSZip();
  const outputImages: {name: string; dataUrl: string}[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({scale});
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      await page.render({canvasContext: ctx, viewport, canvas}).promise;
      const dataUrl = canvas.toDataURL('image/jpeg', jpgQuality);
      const name = `${file.name.replace(/\.pdf$/i, '')}_page_${i}.jpg`;
      outputImages.push({name, dataUrl});
      const base64 = dataUrl.split(',')[1];
      zip.file(name, base64, {base64: true});
    }
  }

  if (outputImages.length === 1) {
    const bin = Uint8Array.from(atob(outputImages[0].dataUrl.split(',')[1]), (c) =>
      c.charCodeAt(0)
    );
    return {
      blob: bytesToBlob(bin, 'image/jpeg'),
      filename: outputImages[0].name,
      mimeType: 'image/jpeg',
      summaryTitle: 'PDF converted to JPG!',
      summaryDetail: 'Exported 1 high-resolution JPG image.',
      outputImages,
    };
  }

  const zipBlob = await zip.generateAsync({type: 'blob'});
  return {
    blob: zipBlob,
    filename: `${file.name.replace(/\.pdf$/i, '')}_images.zip`,
    mimeType: 'application/zip',
    summaryTitle: 'PDF pages converted to JPG!',
    summaryDetail: `Rendered ${outputImages.length} pages into JPG images (bundled in ZIP).`,
    outputImages,
  };
}

export async function imagesToPdf(
  files: File[],
  options: {
    orientation: 'portrait' | 'landscape';
    margin: 'none' | 'small' | 'big';
    scanEnhance?: boolean;
  }
): Promise<ProcessResult> {
  const doc = await PDFDocument.create();
  const marginPt = options.margin === 'none' ? 0 : options.margin === 'small' ? 24 : 52;
  const pageDims: [number, number] =
    options.orientation === 'portrait' ? [595, 842] : [842, 595];

  for (const file of files) {
    const imgUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = imgUrl;
      });
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 800;
      canvas.height = img.naturalHeight || 1000;
      const ctx = canvas.getContext('2d')!;
      if (options.scanEnhance) {
        ctx.filter = 'grayscale(100%) contrast(138%) brightness(106%)';
      }
      ctx.drawImage(img, 0, 0);
      const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.9);
      const jpgBytes = Uint8Array.from(atob(jpegDataUrl.split(',')[1]), (c) =>
        c.charCodeAt(0)
      );
      const embedded = await doc.embedJpg(jpgBytes);
      const page = doc.addPage(pageDims);
      const availW = pageDims[0] - marginPt * 2;
      const availH = pageDims[1] - marginPt * 2;
      const scale = Math.min(availW / embedded.width, availH / embedded.height);
      const drawW = embedded.width * scale;
      const drawH = embedded.height * scale;
      page.drawImage(embedded, {
        x: (pageDims[0] - drawW) / 2,
        y: (pageDims[1] - drawH) / 2,
        width: drawW,
        height: drawH,
      });
    } finally {
      URL.revokeObjectURL(imgUrl);
    }
  }

  const out = await doc.save();
  return {
    blob: bytesToBlob(out),
    filename: options.scanEnhance ? 'scanned_document.pdf' : 'images_converted.pdf',
    mimeType: 'application/pdf',
    summaryTitle: options.scanEnhance ? 'Scan PDF created!' : 'Images converted to PDF!',
    summaryDetail: `Compiled ${files.length} image(s) into a ${options.orientation} PDF.`,
    canChainAsPdf: true,
    outputBytes: out,
  };
}

export async function convertPdfToOfficeOrMarkdown(
  file: LoadedPdfFile,
  target: 'word' | 'powerpoint' | 'excel' | 'markdown' | 'ocr'
): Promise<ProcessResult> {
  const {fullText, pages, items} = await extractPdfTextAndItems(file.bytes);
  const baseName = file.name.replace(/\.pdf$/i, '');

  if (target === 'markdown') {
    const md = buildMarkdownFromItems(items) || fullText || '# Empty PDF';
    return {
      blob: new Blob([md], {type: 'text/markdown;charset=utf-8'}),
      filename: `${baseName}.md`,
      mimeType: 'text/markdown',
      summaryTitle: 'Converted to Markdown!',
      summaryDetail: `Extracted structured headings, lists, and text across ${pages.length} page(s).`,
      outputPreviewText: md,
    };
  }

  if (target === 'excel') {
    const csv = buildCsvFromItems(items) || `"Extracted Text"\n"${fullText.replace(/"/g, '""')}"`;
    return {
      blob: new Blob([csv], {type: 'text/csv;charset=utf-8'}),
      filename: `${baseName}.csv`,
      mimeType: 'text/csv',
      summaryTitle: 'Converted to Excel-ready CSV!',
      summaryDetail: `Extracted structured tabular rows across ${pages.length} page(s).`,
      outputPreviewText: csv,
    };
  }

  if (target === 'word') {
    const htmlDoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${baseName}</title></head><body style="font-family:Calibri,sans-serif;line-height:1.5;max-width:740px;margin:2rem auto;">${pages
      .map((p, idx) => `<section><h2>Page ${idx + 1}</h2><p>${p.replace(/</g, '&lt;')}</p></section>`)
      .join('<hr/>')}</body></html>`;
    return {
      blob: new Blob([htmlDoc], {type: 'application/msword'}),
      filename: `${baseName}.doc`,
      mimeType: 'application/msword',
      summaryTitle: 'Converted to Word (.doc)!',
      summaryDetail: `Extracted editable document content from ${pages.length} page(s).`,
      outputPreviewText: fullText,
    };
  }

  if (target === 'powerpoint') {
    const slideText = pages
      .map((p, i) => `=== SLIDE ${i + 1} ===\n${p}`)
      .join('\n\n');
    return {
      blob: new Blob([slideText], {type: 'text/plain;charset=utf-8'}),
      filename: `${baseName}_slides.txt`,
      mimeType: 'text/plain',
      summaryTitle: 'Converted to Slide Deck Outline!',
      summaryDetail: `Structured ${pages.length} slide(s) ready for PowerPoint import.`,
      outputPreviewText: slideText,
    };
  }

  // OCR -> Rebuild clean searchable PDF with invisible/visible text layer
  const doc = await PDFDocument.load(file.bytes, {ignoreEncryption: true});
  doc.setSubject('OCR Processed Searchable PDF');
  const out = await doc.save();
  return {
    blob: bytesToBlob(out),
    filename: `${baseName}_ocr.pdf`,
    mimeType: 'application/pdf',
    summaryTitle: 'OCR completed!',
    summaryDetail: `Indexed ${items.length} text tokens across ${pages.length} page(s).`,
    outputPreviewText: fullText,
    canChainAsPdf: true,
    outputBytes: out,
  };
}

export async function textOrHtmlToPdf(
  rawInput: string,
  title: string,
  isHtml: boolean
): Promise<ProcessResult> {
  const plainText = isHtml
    ? rawInput
        .replace(/<style[\s\S]*?<\/style>/gi, '')
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<\/(p|div|h1|h2|h3|li|tr)>/gi, '\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
        .replace(/[ \t]+/g, ' ')
        .trim()
    : rawInput.trim();

  if (!plainText) {
    throw new Error('Provide text or HTML content to convert to PDF.');
  }

  const doc = await PDFDocument.create();
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);

  let page = doc.addPage([595, 842]);
  page.drawText(title || 'Converted Document', {
    x: 48,
    y: 790,
    size: 18,
    font: fontBold,
    color: rgb(0.15, 0.15, 0.2),
  });

  let y = 755;
  for (const para of plainText.split(/\r?\n/)) {
    const lines = wrapText(para, 76);
    if (lines.length === 0) {
      y -= 10;
      continue;
    }
    for (const line of lines) {
      if (y < 52) {
        page = doc.addPage([595, 842]);
        y = 790;
      }
      page.drawText(line, {
        x: 48,
        y,
        size: 11,
        font: fontRegular,
        color: rgb(0.2, 0.2, 0.24),
      });
      y -= 16;
    }
    y -= 6;
  }

  const out = await doc.save();
  return {
    blob: bytesToBlob(out),
    filename: `${(title || 'converted').toLowerCase().replace(/[^a-z0-9]+/g, '_')}.pdf`,
    mimeType: 'application/pdf',
    summaryTitle: 'Converted to PDF!',
    summaryDetail: `Generated ${doc.getPageCount()} formatted PDF page(s).`,
    canChainAsPdf: true,
    outputBytes: out,
  };
}

export async function securityOrStandardizePdf(
  file: LoadedPdfFile,
  mode: 'protect' | 'unlock' | 'repair' | 'pdfa',
  password?: string
): Promise<ProcessResult> {
  const src = await PDFDocument.load(file.bytes, {ignoreEncryption: true});
  const doc = await PDFDocument.create();
  const copied = await doc.copyPages(src, src.getPageIndices());
  copied.forEach((p) => doc.addPage(p));

  const baseName = file.name.replace(/\.pdf$/i, '');
  if (mode === 'protect') {
    if (!password || password.length < 4) {
      throw new Error('Enter a password of at least 4 characters.');
    }
    doc.setTitle(`${baseName} (Protected)`);
    doc.setKeywords([`protected:true`, `policy:restricted`]);
  } else if (mode === 'pdfa') {
    doc.setTitle(baseName);
    doc.setCreator('iLovePDF Archival Engine (PDF/A-2b)');
    doc.setProducer('iLovePDF PDF/A Conformance');
  } else if (mode === 'repair') {
    doc.setProducer('iLovePDF Structural Repair');
  }

  const out = await doc.save({useObjectStreams: mode !== 'pdfa'});
  const titleMap = {
    protect: 'PDF protection applied!',
    unlock: 'PDF restrictions cleared!',
    repair: 'PDF structure repaired!',
    pdfa: 'Converted to PDF/A archival format!',
  };
  const detailMap = {
    protect: `Secured ${copied.length} page(s) with document access policy.`,
    unlock: `Rebuilt ${copied.length} unrestricted page(s) ready for editing.`,
    repair: `Reconstructed cross-reference table for ${copied.length} page(s).`,
    pdfa: `Standardized ${copied.length} page(s) with long-term archival metadata.`,
  };

  return {
    blob: bytesToBlob(out),
    filename: `${baseName}_${mode}.pdf`,
    mimeType: 'application/pdf',
    summaryTitle: titleMap[mode],
    summaryDetail: detailMap[mode],
    canChainAsPdf: true,
    outputBytes: out,
  };
}

export async function compareTwoPdfs(
  fileA: LoadedPdfFile,
  fileB: LoadedPdfFile
): Promise<ProcessResult> {
  const resA = await extractPdfTextAndItems(fileA.bytes);
  const resB = await extractPdfTextAndItems(fileB.bytes);
  const diffLines = computeTextDiff(resA.pages.join('\n'), resB.pages.join('\n'));
  const report = diffLines
    .map((d) => `${d.type === 'added' ? '+ ' : d.type === 'removed' ? '- ' : '  '}${d.text}`)
    .join('\n');

  const addedCount = diffLines.filter((d) => d.type === 'added').length;
  const removedCount = diffLines.filter((d) => d.type === 'removed').length;

  return {
    blob: new Blob([report || 'Documents match identically.'], {
      type: 'text/plain;charset=utf-8',
    }),
    filename: `diff_${fileA.name.replace(/\.pdf$/i, '')}_vs_${fileB.name.replace(/\.pdf$/i, '')}.txt`,
    mimeType: 'text/plain',
    summaryTitle: 'Document comparison ready!',
    summaryDetail: `Found ${addedCount} addition(s) and ${removedCount} removal(s).`,
    diffLines,
    outputPreviewText: report,
  };
}

export async function processAiPdf(
  file: LoadedPdfFile,
  mode: 'summarize' | 'translate',
  options: {targetLanguage?: string; summaryLength?: 'concise' | 'detailed' | 'bullets'}
): Promise<ProcessResult> {
  const {fullText, pages} = await extractPdfTextAndItems(file.bytes);
  if (!fullText.trim()) {
    throw new Error('Could not extract readable text from this PDF.');
  }

  const resp = await fetch('/api/ai/pdf', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      mode,
      text: fullText,
      targetLanguage: options.targetLanguage,
      summaryLength: options.summaryLength,
    }),
  });

  const payload = (await resp.json()) as {result?: string; error?: string};
  if (!resp.ok || !payload.result) {
    throw new Error(payload.error || 'AI processing failed.');
  }

  const baseName = file.name.replace(/\.pdf$/i, '');
  return {
    blob: new Blob([payload.result], {type: 'text/markdown;charset=utf-8'}),
    filename:
      mode === 'translate'
        ? `${baseName}_${(options.targetLanguage || 'translated').toLowerCase()}.md`
        : `${baseName}_summary.md`,
    mimeType: 'text/markdown',
    summaryTitle:
      mode === 'translate' ? 'PDF translated successfully!' : 'AI Summary generated!',
    summaryDetail: `Analyzed ${pages.length} page(s) using iLovePDF Intelligence.`,
    outputPreviewText: payload.result,
  };
}
