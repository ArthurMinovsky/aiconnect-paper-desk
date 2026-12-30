// Browser ToolSource for Paper Desk: three read-only discovery/comparison tools and one
// write tool (`save_reading_note`) protected by AI Connect's tool approval gate.

import { toolError } from '@tensorpass/aiconnect';
import type { ToolDefinition, ToolSource } from '@tensorpass/aiconnect';
import {
  comparePapers, getPaperById, parseReadingNoteArgs, PRIORITIES, searchPapers,
} from './paperCatalog.ts';
import type { PaperTopic, ReadingNote } from './paperCatalog.ts';

export const SEARCH_PAPERS_TOOL = 'search_papers';
export const GET_PAPER_TOOL = 'get_paper';
export const COMPARE_PAPERS_TOOL = 'compare_papers';
export const SAVE_READING_NOTE_TOOL = 'save_reading_note';

export const PAPER_TOOL_LABELS: Record<string, string> = {
  [SEARCH_PAPERS_TOOL]: 'Searching paper library',
  [GET_PAPER_TOOL]: 'Reading paper dossier',
  [COMPARE_PAPERS_TOOL]: 'Comparing papers',
  [SAVE_READING_NOTE_TOOL]: 'Save reading note',
};

const TOPICS: readonly PaperTopic[] = ['architecture', 'adaptation', 'reasoning', 'retrieval-tools'];

export const PAPER_TOOLS: ToolDefinition[] = [
  {
    name: SEARCH_PAPERS_TOOL,
    title: 'Search research papers',
    description: 'Search the curated AI systems and agent paper library by keywords, topic, or minimum publication year. Returns concise metadata and paper IDs.',
    annotations: { readOnlyHint: true, openWorldHint: false },
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          maxLength: 200,
          description: 'Keywords about a method, bottleneck, author, or benchmark, such as "KV cache" or "low-rank adaptation".',
        },
        topic: {
          type: 'string',
          enum: [...TOPICS],
          description: 'Optional topic filter.',
        },
        sinceYear: {
          type: 'integer',
          minimum: 2017,
          maximum: 2030,
          description: 'Optional minimum publication year.',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 12,
          description: 'Maximum number of matching papers to return (default 6).',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: GET_PAPER_TOOL,
    title: 'Read paper dossier',
    description: 'Fetch the full structured dossier of a single paper by its id or arXiv ID, including method, compute profile, key result, limitations, and arXiv link.',
    annotations: { readOnlyHint: true, openWorldHint: false },
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          minLength: 2,
          maxLength: 60,
          description: 'Paper id (for example "flashattention-2022") or arXiv id (for example "2205.14135").',
        },
      },
      required: ['id'],
      additionalProperties: false,
    },
  },
  {
    name: COMPARE_PAPERS_TOOL,
    title: 'Compare research papers',
    description: 'Compare 2 to 4 papers side by side across method, compute/memory profile, key empirical results, and limitations.',
    annotations: { readOnlyHint: true, openWorldHint: false },
    inputSchema: {
      type: 'object',
      properties: {
        ids: {
          type: 'array',
          minItems: 2,
          maxItems: 4,
          items: { type: 'string', maxLength: 60 },
          description: 'Two to four paper IDs returned by search_papers.',
        },
      },
      required: ['ids'],
      additionalProperties: false,
    },
  },
  {
    name: SAVE_READING_NOTE_TOOL,
    title: 'Save a paper to the reading list',
    description: 'Save or update a paper in the visitor reading list with a reading priority and a concise takeaway note. Always requires visitor approval.',
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: 'object',
      properties: {
        paperId: {
          type: 'string',
          minLength: 2,
          maxLength: 60,
          description: 'Paper id or arXiv id from the curated library.',
        },
        priority: {
          type: 'string',
          enum: [...PRIORITIES],
          description: 'Reading priority: must-read, skim, or reference.',
        },
        note: {
          type: 'string',
          minLength: 4,
          maxLength: 280,
          description: 'Concise note explaining why this paper matters for the visitor task.',
        },
      },
      required: ['paperId', 'priority', 'note'],
      additionalProperties: false,
    },
  },
];

export function createPaperTools(onSaveNote: (note: ReadingNote) => void): ToolSource {
  return {
    async listTools() {
      return PAPER_TOOLS;
    },
    async callTool(name: string, args: Record<string, unknown>) {
      if (name === SEARCH_PAPERS_TOOL) {
        const query = typeof args.query === 'string' ? args.query.slice(0, 200) : '';
        const topic = typeof args.topic === 'string' && TOPICS.includes(args.topic as PaperTopic)
          ? (args.topic as PaperTopic)
          : undefined;
        const sinceYear = typeof args.sinceYear === 'number' && Number.isInteger(args.sinceYear)
          ? args.sinceYear
          : undefined;
        const limit = typeof args.limit === 'number' && Number.isInteger(args.limit) ? args.limit : 6;
        const results = searchPapers({ query, topic, sinceYear, limit });
        return JSON.stringify(results.map((paper) => ({
          id: paper.id,
          title: paper.title,
          authors: paper.authors,
          year: paper.year,
          venue: paper.venue,
          arxivId: paper.arxivId,
          url: paper.url,
          topic: paper.topic,
          summary: paper.summary,
          computeProfile: paper.computeProfile,
        })));
      }

      if (name === GET_PAPER_TOOL) {
        const id = typeof args.id === 'string' ? args.id : '';
        const paper = getPaperById(id);
        if (!paper) {
          return toolError(`No paper found for id "${id}". Call ${SEARCH_PAPERS_TOOL} first.`);
        }
        return JSON.stringify(paper);
      }

      if (name === COMPARE_PAPERS_TOOL) {
        const ids = Array.isArray(args.ids) ? args.ids.filter((item): item is string => typeof item === 'string') : [];
        const comparison = comparePapers(ids);
        if ('error' in comparison) {
          return toolError(comparison.error);
        }
        return JSON.stringify(comparison);
      }

      if (name === SAVE_READING_NOTE_TOOL) {
        const parsed = parseReadingNoteArgs(args);
        if ('error' in parsed) {
          return toolError(parsed.error);
        }
        const paper = getPaperById(parsed.paperId)!;
        const saved: ReadingNote = {
          paperId: paper.id,
          title: paper.title,
          priority: parsed.priority,
          note: parsed.note,
          savedAt: new Date().toISOString(),
        };
        onSaveNote(saved);
        return JSON.stringify({ saved: true, ...saved });
      }

      return toolError(`Unknown tool ${name}.`);
    },
  };
}
