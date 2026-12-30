// Unit tests for the browser ToolSource exposed to AI Connect.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isToolError } from '@tensorpass/aiconnect';
import type { ReadingNote } from './paperCatalog.ts';
import {
  COMPARE_PAPERS_TOOL, createPaperTools, GET_PAPER_TOOL, SAVE_READING_NOTE_TOOL, SEARCH_PAPERS_TOOL,
} from './paperTools.ts';

test('listTools marks read tools readOnlyHint=true and save_reading_note readOnlyHint=false', async () => {
  const source = createPaperTools(() => undefined);
  const tools = await source.listTools();
  assert.equal(tools.length, 4);
  const byName = new Map(tools.map((tool) => [tool.name, tool]));
  assert.equal(byName.get(SEARCH_PAPERS_TOOL)?.annotations?.readOnlyHint, true);
  assert.equal(byName.get(GET_PAPER_TOOL)?.annotations?.readOnlyHint, true);
  assert.equal(byName.get(COMPARE_PAPERS_TOOL)?.annotations?.readOnlyHint, true);
  assert.equal(byName.get(SAVE_READING_NOTE_TOOL)?.annotations?.readOnlyHint, false);
});

test('search_papers, get_paper, and compare_papers return JSON and fail cleanly on invalid ids', async () => {
  const source = createPaperTools(() => undefined);
  const found = JSON.parse(await source.callTool(SEARCH_PAPERS_TOOL, { query: 'quantized 4-bit' }) as string);
  assert.equal(found[0].id, 'qlora-2023');

  const dossier = JSON.parse(await source.callTool(GET_PAPER_TOOL, { id: 'qlora-2023' }) as string);
  assert.equal(dossier.arxivId, '2305.14314');

  const missing = await source.callTool(GET_PAPER_TOOL, { id: 'missing-paper' }) as string;
  assert.equal(isToolError(missing), true);

  const comparison = JSON.parse(
    await source.callTool(COMPARE_PAPERS_TOOL, { ids: ['lora-2021', 'qlora-2023'] }) as string,
  );
  assert.equal(comparison.papers.length, 2);
});

test('save_reading_note invokes callback on valid payload and returns toolError on invalid payload', async () => {
  const saved: ReadingNote[] = [];
  const source = createPaperTools((note) => saved.push(note));

  const ok = JSON.parse(await source.callTool(SAVE_READING_NOTE_TOOL, {
    paperId: 'dpo-2023',
    priority: 'must-read',
    note: 'Review closed-form KL reward derivation for post-training.',
  }) as string);
  assert.equal(ok.saved, true);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].paperId, 'dpo-2023');
  assert.equal(saved[0].priority, 'must-read');

  const invalid = await source.callTool(SAVE_READING_NOTE_TOOL, {
    paperId: 'dpo-2023',
    priority: 'invalid',
    note: 'Short',
  }) as string;
  assert.equal(isToolError(invalid), true);
  assert.equal(saved.length, 1);
});
