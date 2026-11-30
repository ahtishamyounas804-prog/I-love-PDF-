import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatBytes,
  calculateCompressionSavings,
  parsePageRanges,
  normalizeRotation,
  computeGridPosition,
  formatPageNumberLabel,
  buildMarkdownFromItems,
  buildCsvFromItems,
  computeTextDiff,
  validateWorkflowSteps,
} from './pdfLogic';

test('formatBytes formats bytes, KB, and MB cleanly', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2.0 KB');
  assert.equal(formatBytes(153600), '150 KB');
  assert.equal(formatBytes(2 * 1024 * 1024), '2.00 MB');
});

test('calculateCompressionSavings computes saved bytes and percent', () => {
  assert.deepEqual(calculateCompressionSavings(1000, 400), {
    savedBytes: 600,
    percentSaved: 60,
  });
  assert.deepEqual(calculateCompressionSavings(500, 700), {
    savedBytes: 0,
    percentSaved: 0,
  });
});

test('parsePageRanges parses single pages, ranges, and rejects invalid inputs', () => {
  assert.deepEqual(parsePageRanges('1-3, 5', 6), {pages: [1, 2, 3, 5]});
  assert.deepEqual(parsePageRanges('', 3), {pages: [1, 2, 3]});
  assert.equal(parsePageRanges('4-2', 5).pages.length, 0);
  assert.ok(parsePageRanges('4-2', 5).error);
  assert.ok(parsePageRanges('1-9', 5).error);
  assert.ok(parsePageRanges('abc', 5).error);
});

test('normalizeRotation wraps negative and large angles to 0/90/180/270', () => {
  assert.equal(normalizeRotation(0), 0);
  assert.equal(normalizeRotation(90), 90);
  assert.equal(normalizeRotation(360), 0);
  assert.equal(normalizeRotation(-90), 270);
  assert.equal(normalizeRotation(450), 90);
});

test('computeGridPosition places elements accurately across 9-grid anchors', () => {
  const bottomCenter = computeGridPosition(600, 800, 'bottom-center', 24, 40, 14);
  assert.equal(bottomCenter.x, 280);
  assert.equal(bottomCenter.y, 24);

  const topRight = computeGridPosition(600, 800, 'top-right', 20, 40, 14);
  assert.equal(topRight.x, 540);
  assert.equal(topRight.y, 766);
});

test('formatPageNumberLabel formats numbering templates with custom start number', () => {
  assert.equal(formatPageNumberLabel(0, 5, 'number', 1), '1');
  assert.equal(formatPageNumberLabel(1, 5, 'slash', 1), '2 / 5');
  assert.equal(formatPageNumberLabel(0, 3, 'page-of', 10), 'Page 10 of 12');
});

test('buildMarkdownFromItems detects headings and lists by font size and prefix', () => {
  const md = buildMarkdownFromItems([
    {text: 'Annual Report', x: 50, y: 700, fontSize: 22},
    {text: 'Overview', x: 50, y: 650, fontSize: 15},
    {text: '- First milestone completed', x: 50, y: 620, fontSize: 11},
    {text: 'Summary paragraph text.', x: 50, y: 590, fontSize: 11},
  ]);
  assert.match(md, /^# Annual Report/m);
  assert.match(md, /^## Overview/m);
  assert.match(md, /^- First milestone completed/m);
});

test('buildCsvFromItems groups text items by row and escapes quotes', () => {
  const csv = buildCsvFromItems([
    {text: 'Item', x: 10, y: 100, fontSize: 12},
    {text: 'Price', x: 200, y: 100, fontSize: 12},
    {text: 'Widget "Pro"', x: 10, y: 80, fontSize: 12},
    {text: '$49', x: 200, y: 80, fontSize: 12},
  ]);
  assert.equal(csv, '"Item","Price"\n"Widget ""Pro""","$49"');
});

test('computeTextDiff identifies unchanged, removed, and added lines', () => {
  const diff = computeTextDiff('Line A\nLine B', 'Line A\nLine C');
  assert.equal(diff.some((d) => d.type === 'same' && d.text === 'Line A'), true);
  assert.equal(diff.some((d) => d.type === 'removed' && d.text === 'Line B'), true);
  assert.equal(diff.some((d) => d.type === 'added' && d.text === 'Line C'), true);
});

test('validateWorkflowSteps requires at least 2 valid steps', () => {
  assert.equal(
    validateWorkflowSteps([{id: '1', toolId: 'merge-pdf', label: 'Merge PDF'}]).valid,
    false
  );
  assert.equal(
    validateWorkflowSteps([
      {id: '1', toolId: 'merge-pdf', label: 'Merge PDF'},
      {id: '2', toolId: 'compress-pdf', label: 'Compress PDF'},
    ]).valid,
    true
  );
});
