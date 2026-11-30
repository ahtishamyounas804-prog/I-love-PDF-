export type GridPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'middle-center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export interface ExtractedTextItem {
  text: string;
  x: number;
  y: number;
  fontSize: number;
}

export interface WorkflowStep {
  id: string;
  toolId: string;
  label: string;
}

export interface DiffLine {
  type: 'same' | 'added' | 'removed';
  text: string;
  lineNumber: number;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function calculateCompressionSavings(
  originalBytes: number,
  compressedBytes: number
): {savedBytes: number; percentSaved: number} {
  if (originalBytes <= 0) return {savedBytes: 0, percentSaved: 0};
  const savedBytes = Math.max(0, originalBytes - compressedBytes);
  const percentSaved = Math.max(
    0,
    Math.min(99, Math.round((savedBytes / originalBytes) * 100))
  );
  return {savedBytes, percentSaved};
}

export function parsePageRanges(
  rangeStr: string,
  totalPages: number
): {pages: number[]; error?: string} {
  if (totalPages < 1) {
    return {pages: [], error: 'Document has no pages.'};
  }
  const trimmed = rangeStr.trim();
  if (!trimmed) {
    return {
      pages: Array.from({length: totalPages}, (_, i) => i + 1),
    };
  }

  const parts = trimmed
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    return {pages: [], error: 'Enter at least one valid page or range.'};
  }

  const seen = new Set<number>();
  const result: number[] = [];

  for (const part of parts) {
    if (/^\d+$/.test(part)) {
      const page = Number(part);
      if (page < 1 || page > totalPages) {
        return {
          pages: [],
          error: `Page ${page} is out of bounds (1–${totalPages}).`,
        };
      }
      if (!seen.has(page)) {
        seen.add(page);
        result.push(page);
      }
    } else if (/^\d+\s*-\s*\d+$/.test(part)) {
      const [startStr, endStr] = part.split('-').map((s) => s.trim());
      const start = Number(startStr);
      const end = Number(endStr);
      if (start < 1 || end < 1 || start > totalPages || end > totalPages) {
        return {
          pages: [],
          error: `Range "${part}" is out of bounds (1–${totalPages}).`,
        };
      }
      if (start > end) {
        return {
          pages: [],
          error: `Range "${part}" has start greater than end.`,
        };
      }
      for (let p = start; p <= end; p++) {
        if (!seen.has(p)) {
          seen.add(p);
          result.push(p);
        }
      }
    } else {
      return {
        pages: [],
        error: `Invalid range token "${part}". Use formats like "1-3, 5".`,
      };
    }
  }

  return {pages: result};
}

export function normalizeRotation(deg: number): 0 | 90 | 180 | 270 {
  const mod = ((deg % 360) + 360) % 360;
  if (mod === 90) return 90;
  if (mod === 180) return 180;
  if (mod === 270) return 270;
  return 0;
}

export function computeGridPosition(
  pageWidth: number,
  pageHeight: number,
  position: GridPosition,
  marginPt: number,
  elementWidth: number,
  elementHeight: number
): {x: number; y: number} {
  const safeMargin = Math.max(4, marginPt);

  let x = safeMargin;
  if (position.endsWith('center')) {
    x = (pageWidth - elementWidth) / 2;
  } else if (position.endsWith('right')) {
    x = pageWidth - elementWidth - safeMargin;
  }

  let y = safeMargin;
  if (position.startsWith('middle')) {
    y = (pageHeight - elementHeight) / 2;
  } else if (position.startsWith('top')) {
    y = pageHeight - elementHeight - safeMargin;
  }

  return {
    x: Math.max(4, Math.round(x * 100) / 100),
    y: Math.max(4, Math.round(y * 100) / 100),
  };
}

export function formatPageNumberLabel(
  pageIndex: number,
  totalPages: number,
  template: 'number' | 'slash' | 'of' | 'page-of',
  startFrom: number
): string {
  const displayNum = startFrom + pageIndex;
  const displayTotal = startFrom + totalPages - 1;
  switch (template) {
    case 'number':
      return `${displayNum}`;
    case 'slash':
      return `${displayNum} / ${displayTotal}`;
    case 'of':
      return `${displayNum} of ${displayTotal}`;
    case 'page-of':
      return `Page ${displayNum} of ${displayTotal}`;
  }
}

export function buildMarkdownFromItems(items: ExtractedTextItem[]): string {
  if (items.length === 0) return '';

  const rows: ExtractedTextItem[][] = [];
  const sorted = [...items].sort((a, b) => {
    if (Math.abs(b.y - a.y) > 4) return b.y - a.y;
    return a.x - b.x;
  });

  for (const item of sorted) {
    const text = item.text.trim();
    if (!text) continue;
    const lastRow = rows[rows.length - 1];
    if (lastRow && Math.abs(lastRow[0].y - item.y) <= 4) {
      lastRow.push(item);
    } else {
      rows.push([item]);
    }
  }

  const sizeCounts = new Map<number, number>();
  for (const item of items) {
    if (Number.isFinite(item.fontSize) && item.fontSize > 0) {
      const rounded = Math.round(item.fontSize * 2) / 2;
      sizeCounts.set(rounded, (sizeCounts.get(rounded) || 0) + item.text.trim().length);
    }
  }
  let bodySize = 12;
  let maxWeight = -1;
  for (const [size, weight] of sizeCounts.entries()) {
    if (weight > maxWeight || (weight === maxWeight && size < bodySize)) {
      maxWeight = weight;
      bodySize = size;
    }
  }

  const lines: string[] = [];
  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);
    const lineText = row.map((r) => r.text.trim()).join(' ').replace(/\s+/g, ' ').trim();
    if (!lineText) continue;
    const maxFont = Math.max(...row.map((r) => r.fontSize || bodySize));
    if (maxFont >= bodySize * 1.45 && lineText.length < 120) {
      lines.push(`# ${lineText}`);
    } else if (maxFont >= bodySize * 1.2 && lineText.length < 120) {
      lines.push(`## ${lineText}`);
    } else if (/^[-•*]\s+/.test(lineText)) {
      lines.push(`- ${lineText.replace(/^[-•*]\s+/, '')}`);
    } else {
      lines.push(lineText);
    }
  }

  return lines.join('\n\n');
}

export function buildCsvFromItems(items: ExtractedTextItem[]): string {
  if (items.length === 0) return '';

  const rows: ExtractedTextItem[][] = [];
  const sorted = [...items].sort((a, b) => {
    if (Math.abs(b.y - a.y) > 5) return b.y - a.y;
    return a.x - b.x;
  });

  for (const item of sorted) {
    const text = item.text.trim();
    if (!text) continue;
    const lastRow = rows[rows.length - 1];
    if (lastRow && Math.abs(lastRow[0].y - item.y) <= 5) {
      lastRow.push(item);
    } else {
      rows.push([item]);
    }
  }

  return rows
    .map((row) => {
      row.sort((a, b) => a.x - b.x);
      return row
        .map((cell) => {
          const escaped = cell.text.trim().replace(/"/g, '""');
          return `"${escaped}"`;
        })
        .join(',');
    })
    .join('\n');
}

export function computeTextDiff(textA: string, textB: string): DiffLine[] {
  const linesA = textA.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const linesB = textB.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const setA = new Set(linesA);
  const setB = new Set(linesB);

  const diffs: DiffLine[] = [];
  const maxLen = Math.max(linesA.length, linesB.length);
  let i = 0;
  let j = 0;

  while (i < linesA.length || j < linesB.length) {
    const a = linesA[i];
    const b = linesB[j];
    if (a !== undefined && b !== undefined && a === b) {
      diffs.push({type: 'same', text: a, lineNumber: i + 1});
      i++;
      j++;
    } else if (a !== undefined && !setB.has(a)) {
      diffs.push({type: 'removed', text: a, lineNumber: i + 1});
      i++;
    } else if (b !== undefined && !setA.has(b)) {
      diffs.push({type: 'added', text: b, lineNumber: j + 1});
      j++;
    } else if (a !== undefined) {
      diffs.push({type: 'removed', text: a, lineNumber: i + 1});
      i++;
    } else if (b !== undefined) {
      diffs.push({type: 'added', text: b, lineNumber: j + 1});
      j++;
    }
    if (diffs.length > maxLen * 2 + 20) break;
  }

  return diffs;
}

export function validateWorkflowSteps(steps: WorkflowStep[]): {
  valid: boolean;
  error?: string;
} {
  if (steps.length < 2) {
    return {
      valid: false,
      error: 'Add at least 2 tools to build an automated PDF workflow.',
    };
  }
  const hasBlank = steps.some((s) => !s.toolId.trim());
  if (hasBlank) {
    return {valid: false, error: 'Every workflow step must select a valid tool.'};
  }
  return {valid: true};
}
