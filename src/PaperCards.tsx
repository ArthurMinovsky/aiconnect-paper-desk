// Custom editorial cards rendered beneath AI Connect answers (`renderToolResults`) and inside
// AI Connect's tool approval card (`approvalDetails`) for `save_reading_note`.

import type { ReactNode } from 'react';
import { isToolError } from '@tensorpass/aiconnect';
import type { ToolCall } from '@tensorpass/aiconnect';
import type { ChatTurn } from '@tensorpass/aiconnect-react';
import {
  getPaperById, parseReadingNoteArgs, PRIORITY_LABELS, TOPIC_LABELS,
} from './paperCatalog.ts';
import type { Paper } from './paperCatalog.ts';
import {
  COMPARE_PAPERS_TOOL, GET_PAPER_TOOL, SAVE_READING_NOTE_TOOL, SEARCH_PAPERS_TOOL,
} from './paperTools.ts';

function extractPapersFromTurn(turn: ChatTurn): Paper[] {
  const byId = new Map<string, Paper>();
  for (const { call, result } of turn.tools) {
    if (typeof result !== 'string' || !result || isToolError(result)) {
      continue;
    }
    try {
      const parsed = JSON.parse(result) as unknown;
      if (call.name === SEARCH_PAPERS_TOOL && Array.isArray(parsed)) {
        for (const item of parsed as { id?: string }[]) {
          const paper = item.id ? getPaperById(item.id) : undefined;
          if (paper) {
            byId.set(paper.id, paper);
          }
        }
      } else if (call.name === GET_PAPER_TOOL && typeof parsed === 'object' && parsed !== null) {
        const id = (parsed as { id?: string }).id;
        const paper = id ? getPaperById(id) : undefined;
        if (paper) {
          byId.set(paper.id, paper);
        }
      } else if (call.name === COMPARE_PAPERS_TOOL && typeof parsed === 'object' && parsed !== null) {
        const list = (parsed as { papers?: { id?: string }[] }).papers ?? [];
        for (const item of list) {
          const paper = item.id ? getPaperById(item.id) : undefined;
          if (paper) {
            byId.set(paper.id, paper);
          }
        }
      }
    } catch {
      continue;
    }
  }
  return [...byId.values()];
}

function citedPapersInOrder(turn: ChatTurn): Paper[] {
  const answer = turn.answer.toLowerCase();
  const candidates = extractPapersFromTurn(turn);
  const cited = candidates
    .map((paper) => {
      const titlePos = answer.indexOf(paper.title.toLowerCase());
      const shortTitle = paper.title.split(':')[0].toLowerCase();
      const shortPos = answer.indexOf(shortTitle);
      const arxivPos = answer.indexOf(paper.arxivId.toLowerCase());
      const positions = [titlePos, shortPos, arxivPos].filter((pos) => pos >= 0);
      const position = positions.length > 0 ? Math.min(...positions) : -1;
      return { paper, position };
    })
    .filter(({ position }) => position >= 0)
    .sort((a, b) => a.position - b.position)
    .map(({ paper }) => paper);
  return cited.length > 0 ? cited : candidates.slice(0, 3);
}

export function createPaperResultsRenderer(onInspect: (paper: Paper) => void) {
  return (turn: ChatTurn): ReactNode => {
    const papers = citedPapersInOrder(turn);
    if (papers.length === 0) {
      return null;
    }
    return (
      <ul className="result-cards" aria-label="Referenced papers">
        {papers.map((paper) => (
          <li key={paper.id} className="result-card">
            <div className="result-card-head">
              <span className="result-venue">{paper.venue}</span>
              <span className="result-arxiv">arXiv:{paper.arxivId}</span>
            </div>
            <p className="result-title">{paper.title}</p>
            <p className="result-meta">{TOPIC_LABELS[paper.topic]}</p>
            <div className="result-actions">
              <button type="button" className="text-btn" onClick={() => onInspect(paper)}>
                Inspect dossier
              </button>
              <a className="text-link" href={paper.url} target="_blank" rel="noreferrer">
                Read on arXiv
              </a>
            </div>
          </li>
        ))}
      </ul>
    );
  };
}

export function noteApprovalDetails(call: ToolCall): ReactNode {
  if (call.name !== SAVE_READING_NOTE_TOOL) {
    return undefined;
  }
  const parsed = parseReadingNoteArgs(call.arguments);
  if ('error' in parsed) {
    return undefined;
  }
  const paper = getPaperById(parsed.paperId);
  if (!paper) {
    return undefined;
  }
  return (
    <div className="approval-note-card">
      <div className="approval-note-head">
        <span className={`priority-badge priority-${parsed.priority}`}>
          {PRIORITY_LABELS[parsed.priority]}
        </span>
        <span className="approval-note-venue">{paper.venue}</span>
      </div>
      <p className="approval-note-title">{paper.title}</p>
      <p className="approval-note-body">{parsed.note}</p>
    </div>
  );
}
