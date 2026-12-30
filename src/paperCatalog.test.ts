// Unit tests for paper search, comparison, note validation, and BibTeX formatting.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  comparePapers, formatBibtex, getPaperById, PAPERS, parseReadingNoteArgs, searchPapers,
} from './paperCatalog.ts';

test('searchPapers ranks title and tag matches ahead of body mentions', () => {
  const matches = searchPapers({ query: 'KV cache memory serving' });
  assert.ok(matches.length >= 2);
  assert.equal(matches[0].id, 'pagedattention-2023');
});

test('searchPapers filters by topic and sinceYear and respects limit', () => {
  const matches = searchPapers({ topic: 'adaptation', sinceYear: 2023, limit: 1 });
  assert.equal(matches.length, 1);
  assert.equal(matches[0].topic, 'adaptation');
  assert.ok(matches[0].year >= 2023);
});

test('getPaperById resolves both slug id and arXiv id', () => {
  assert.equal(getPaperById('lora-2021')?.arxivId, '2106.09685');
  assert.equal(getPaperById('2205.14135')?.id, 'flashattention-2022');
  assert.equal(getPaperById('does-not-exist'), undefined);
});

test('comparePapers compares 2 to 4 known papers and refuses fewer than 2', () => {
  const ok = comparePapers(['lora-2021', 'qlora-2023']);
  assert.ok(!('error' in ok));
  assert.deepEqual(ok.papers.map((paper) => paper.id), ['lora-2021', 'qlora-2023']);
  assert.deepEqual(ok.missingIds, []);

  const tooFew = comparePapers(['lora-2021']);
  assert.ok('error' in tooFew);

  const tooMany = comparePapers(PAPERS.slice(0, 5).map((paper) => paper.id));
  assert.ok('error' in tooMany);
});

test('parseReadingNoteArgs validates paperId, priority, and note bounds', () => {
  const valid = parseReadingNoteArgs({
    paperId: '2205.14135',
    priority: 'must-read',
    note: 'Check SRAM tiling block sizes before writing custom kernel.',
  });
  assert.deepEqual(valid, {
    paperId: 'flashattention-2022',
    priority: 'must-read',
    note: 'Check SRAM tiling block sizes before writing custom kernel.',
  });

  assert.ok('error' in parseReadingNoteArgs({ paperId: 'nope', priority: 'skim', note: 'Valid length note' }));
  assert.ok('error' in parseReadingNoteArgs({ paperId: 'lora-2021', priority: 'urgent', note: 'Valid length note' }));
  assert.ok('error' in parseReadingNoteArgs({ paperId: 'lora-2021', priority: 'skim', note: 'ok' }));
  assert.ok('error' in parseReadingNoteArgs({
    paperId: 'lora-2021', priority: 'skim', note: 'x'.repeat(281),
  }));
});

test('formatBibtex includes title, year, arXiv id, and url', () => {
  const bib = formatBibtex(PAPERS[0]);
  assert.match(bib, /@article\{attention2017,/);
  assert.match(bib, /1706\.03762/);
  assert.match(bib, /https:\/\/arxiv\.org\/abs\/1706\.03762/);
});
