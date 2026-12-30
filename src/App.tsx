// Paper Desk: an editorial AI research reading library built with @tensorpass/aiconnect and @tensorpass/aiconnect-react.
// Exercises AiSearch, AiChatPanel (imperative ref handoff), ConnectButton, ToolSource / MCP, Tool Approval with custom
// approvalDetails, custom renderToolResults cards, link guards, attachments, and synchronized light/dark --aic-* theming.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ApprovalPolicy, GuardPolicy } from '@tensorpass/aiconnect';
import {
  AiChatPanel, AiSearch, ConnectButton, useAiConnect,
} from '@tensorpass/aiconnect-react';
import type { AiModuleHandle } from '@tensorpass/aiconnect-react';
import {
  formatBibtex, getPaperById, PAPERS, PRIORITIES, PRIORITY_LABELS, TOPIC_LABELS,
} from './paperCatalog.ts';
import type { Paper, PaperTopic, ReadingNote, ReadingPriority } from './paperCatalog.ts';
import { createPaperResultsRenderer, noteApprovalDetails } from './PaperCards.tsx';
import { createPaperTools, PAPER_TOOL_LABELS, SAVE_READING_NOTE_TOOL } from './paperTools.ts';

const NOTES_STORAGE_KEY = 'paper-desk:reading-notes:v1';
const THEME_STORAGE_KEY = 'paper-desk:theme:v1';
const MCP_URL = import.meta.env.VITE_MCP_URL as string | undefined;

const SYSTEM_INSTRUCTIONS = [
  'You are the research assistant for Paper Desk, a curated library of 12 landmark AI systems, alignment, and agent papers.',
  'Always search or inspect the library using search_papers, get_paper, or compare_papers before citing methods, numbers, or limitations.',
  'Cite exact paper titles and link only to their arXiv URLs returned by the tools.',
  'When the visitor asks to save a paper or takeaway to their reading list, call save_reading_note with a valid paperId, priority (must-read, skim, or reference), and concise note. Wait for their approval.',
  'Be direct, concrete, and structured. Distinguish empirical results reported in a paper from engineering tradeoffs.',
].join(' ');

const SEARCH_SUGGESTIONS = [
  'Compare LoRA and QLoRA memory and throughput tradeoffs',
  'Which papers cut serving latency or KV-cache memory?',
  'Explain how ReAct and Toolformer differ on tool use',
];

const PANEL_SUGGESTIONS = [
  'Compare FlashAttention and PagedAttention in a table',
  'Save FlashAttention as must-read with a note on SRAM tiling',
  'Which papers should I read first before building an LLM agent?',
];

const APPROVAL_POLICY: ApprovalPolicy = {
  mode: 'ask',
  rules: [{ tool: SAVE_READING_NOTE_TOOL, effect: 'ask' }],
};

const GUARD_POLICY: GuardPolicy = {
  allowedLinkHosts: ['arxiv.org'],
};

type ThemeMode = 'light' | 'dark';

function readStoredNotes(): ReadingNote[] {
  try {
    const raw = localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as ReadingNote[]) : [];
  } catch {
    return [];
  }
}

function readInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // ignore storage access errors
  }
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

function ConnectionSummary() {
  const { state } = useAiConnect();
  if (state.status === 'connected') {
    return (
      <span className="status-pill status-connected">
        <span className="status-dot" aria-hidden="true" />
        Connected: {state.providerName}
      </span>
    );
  }
  return (
    <span className="status-pill status-idle">
      <span className="status-dot" aria-hidden="true" />
      BYO AI: ChatGPT, Claude, Gemini, or OpenRouter
    </span>
  );
}

interface DossierDialogProps {
  paper: Paper;
  existingNote: ReadingNote | undefined;
  onClose: () => void;
  onAskPaper: (paper: Paper) => void;
  onSaveNote: (note: ReadingNote) => void;
}

function DossierDialog({ paper, existingNote, onClose, onAskPaper, onSaveNote }: DossierDialogProps) {
  const [priority, setPriority] = useState<ReadingPriority>(existingNote?.priority ?? 'must-read');
  const [noteText, setNoteText] = useState(existingNote?.note ?? '');
  const [copiedBib, setCopiedBib] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const copyBibtex = async () => {
    try {
      await navigator.clipboard.writeText(formatBibtex(paper));
      setCopiedBib(true);
      window.setTimeout(() => setCopiedBib(false), 1800);
    } catch {
      setCopiedBib(false);
    }
  };

  const handleManualSave = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = noteText.trim();
    if (trimmed.length < 4) {
      return;
    }
    onSaveNote({
      paperId: paper.id,
      title: paper.title,
      priority,
      note: trimmed.slice(0, 280),
      savedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="dossier-backdrop" role="presentation" onClick={onClose}>
      <section
        className="dossier-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dossier-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="dossier-head">
          <div>
            <p className="dossier-eyebrow">
              {TOPIC_LABELS[paper.topic]} · {paper.venue} · arXiv:{paper.arxivId}
            </p>
            <h2 id="dossier-title" className="dossier-title">{paper.title}</h2>
            <p className="dossier-authors">{paper.authors}</p>
          </div>
          <button type="button" className="icon-btn" aria-label="Close dossier" onClick={onClose}>
            ✕
          </button>
        </div>

        <dl className="dossier-facts">
          <div>
            <dt>Core method</dt>
            <dd>{paper.method}</dd>
          </div>
          <div>
            <dt>Key empirical result</dt>
            <dd>{paper.keyResult}</dd>
          </div>
          <div>
            <dt>Compute &amp; memory profile</dt>
            <dd>{paper.computeProfile}</dd>
          </div>
          <div>
            <dt>Known limitations</dt>
            <dd>{paper.limitations}</dd>
          </div>
        </dl>

        <div className="dossier-actions">
          <button type="button" className="primary-btn" onClick={() => onAskPaper(paper)}>
            Ask AI about this paper
          </button>
          <a className="secondary-btn" href={paper.url} target="_blank" rel="noreferrer">
            Open arXiv
          </a>
          <button type="button" className="secondary-btn" onClick={() => void copyBibtex()}>
            {copiedBib ? 'BibTeX copied' : 'Copy BibTeX'}
          </button>
        </div>

        <form className="dossier-note-form" onSubmit={handleManualSave}>
          <h3>Reading list note</h3>
          <p className="muted-caption">
            Save directly here, or ask the AI assistant to save a note through AI Connect&apos;s tool approval prompt.
          </p>
          <div className="note-form-row">
            <label htmlFor="dossier-priority">Priority</label>
            <select
              id="dossier-priority"
              value={priority}
              onChange={(event) => setPriority(event.target.value as ReadingPriority)}
            >
              {PRIORITIES.map((value) => (
                <option key={value} value={value}>{PRIORITY_LABELS[value]}</option>
              ))}
            </select>
          </div>
          <label className="sr-only" htmlFor="dossier-note">Takeaway note</label>
          <textarea
            id="dossier-note"
            rows={2}
            maxLength={280}
            placeholder="Write a concise engineering takeaway (4–280 characters)..."
            value={noteText}
            onChange={(event) => setNoteText(event.target.value)}
          />
          <div className="note-form-foot">
            <span className="char-count">{noteText.trim().length}/280</span>
            <button type="submit" className="secondary-btn" disabled={noteText.trim().length < 4}>
              {existingNote ? 'Update note' : 'Save to reading list'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [topic, setTopic] = useState<PaperTopic | 'all'>('all');
  const [filterText, setFilterText] = useState('');
  const [notes, setNotes] = useState<ReadingNote[]>(readStoredNotes);
  const [inspected, setInspected] = useState<Paper | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [copiedExport, setCopiedExport] = useState<'md' | 'bib' | null>(null);
  const panelRef = useRef<AiModuleHandle>(null);

  useEffect(() => {
    document.documentElement.dataset.aicTheme = theme;
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const upsertNote = useCallback((incoming: ReadingNote) => {
    setNotes((current) => {
      const next = [incoming, ...current.filter((item) => item.paperId !== incoming.paperId)];
      try {
        localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const removeNote = useCallback((paperId: string) => {
    setNotes((current) => {
      const next = current.filter((item) => item.paperId !== paperId);
      try {
        localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const tools = useMemo(() => createPaperTools(upsertNote), [upsertNote]);
  const renderToolResults = useMemo(() => createPaperResultsRenderer(setInspected), []);

  const visiblePapers = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return PAPERS.filter((paper) => {
      if (topic !== 'all' && paper.topic !== topic) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        paper.title.toLowerCase().includes(q)
        || paper.authors.toLowerCase().includes(q)
        || paper.method.toLowerCase().includes(q)
        || paper.tags.some((tag) => tag.includes(q))
        || String(paper.year).includes(q)
      );
    });
  }, [topic, filterText]);

  const askAboutPaper = useCallback((paper: Paper) => {
    setInspected(null);
    setPanelOpen(true);
    window.setTimeout(() => {
      panelRef.current?.ask(
        `Summarize the core mechanism, key result, and practical production limitations of "${paper.title}" (${paper.id}).`,
      );
    }, 30);
  }, []);

  const copyReadingList = async (format: 'md' | 'bib') => {
    if (notes.length === 0) {
      return;
    }
    const content = format === 'md'
      ? notes.map((item) => {
        const paper = getPaperById(item.paperId);
        return `- **[${PRIORITY_LABELS[item.priority]}]** [${item.title}](${paper?.url ?? ''}) — ${item.note}`;
      }).join('\n')
      : notes.map((item) => {
        const paper = getPaperById(item.paperId);
        return paper ? formatBibtex(paper) : '';
      }).filter(Boolean).join('\n\n');
    try {
      await navigator.clipboard.writeText(content);
      setCopiedExport(format);
      window.setTimeout(() => setCopiedExport(null), 1800);
    } catch {
      setCopiedExport(null);
    }
  };

  const sharedSourceProps = MCP_URL ? { mcp: MCP_URL } : { tools };
  const notesById = useMemo(() => new Map(notes.map((item) => [item.paperId, item])), [notes]);

  return (
    <div className="page-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-group">
            <span className="brand-monogram" aria-hidden="true">PD</span>
            <div>
              <p className="brand-name">Paper Desk</p>
              <p className="brand-sub">AI Systems &amp; Agent Research Library</p>
            </div>
          </div>

          <div className="topbar-controls">
            <button
              type="button"
              className="secondary-btn"
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              onClick={() => setTheme((current) => (current === 'light' ? 'dark' : 'light'))}
            >
              {theme === 'light' ? 'Dark' : 'Light'}
            </button>
            <ConnectButton className="connect-control" />
            <button
              type="button"
              className="primary-btn"
              onClick={() => setPanelOpen(true)}
            >
              Research Desk{notes.length > 0 ? ` (${notes.length})` : ''}
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        <section className="search-band" aria-labelledby="desk-heading">
          <div className="search-band-head">
            <div>
              <h1 id="desk-heading" className="desk-heading">
                Query and compare landmark AI papers on your own model
              </h1>
              <p className="desk-lead">
                Powered by <a href="https://github.com/tensorpass/aiconnect" target="_blank" rel="noreferrer">TensorPass AI Connect</a>.
                Your browser runs tool calls directly against {MCP_URL ? 'the local MCP server' : 'the structured paper index'} — zero site API keys, zero per-answer inference bill.
              </p>
            </div>
            <ConnectionSummary />
          </div>

          <AiSearch
            className="desk-search"
            system={SYSTEM_INSTRUCTIONS}
            {...sharedSourceProps}
            placeholder="Ask across 12 landmark AI papers..."
            suggestions={SEARCH_SUGGESTIONS}
            toolLabels={PAPER_TOOL_LABELS}
            guards={GUARD_POLICY}
            renderToolResults={renderToolResults}
            credit
          />
        </section>

        <div className="workspace-grid">
          <section className="library-section" aria-labelledby="library-heading">
            <div className="section-header">
              <div>
                <h2 id="library-heading">Curated library</h2>
                <p className="section-count">{visiblePapers.length} of {PAPERS.length} papers</p>
              </div>
              <label className="filter-input-wrap">
                <span className="sr-only">Filter papers by title, author, or tag</span>
                <input
                  type="search"
                  className="filter-input"
                  placeholder="Filter by title, author, tag, or year..."
                  value={filterText}
                  onChange={(event) => setFilterText(event.target.value)}
                />
              </label>
            </div>

            <div className="topic-bar" role="tablist" aria-label="Filter by topic">
              <button
                type="button"
                role="tab"
                aria-selected={topic === 'all'}
                className={topic === 'all' ? 'topic-pill active' : 'topic-pill'}
                onClick={() => setTopic('all')}
              >
                All ({PAPERS.length})
              </button>
              {(Object.keys(TOPIC_LABELS) as PaperTopic[]).map((key) => {
                const count = PAPERS.filter((paper) => paper.topic === key).length;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={topic === key}
                    className={topic === key ? 'topic-pill active' : 'topic-pill'}
                    onClick={() => setTopic(key)}
                  >
                    {TOPIC_LABELS[key]} ({count})
                  </button>
                );
              })}
            </div>

            {visiblePapers.length === 0 ? (
              <p className="empty-box">No papers match that filter. Clear the filter or ask AI Search above.</p>
            ) : (
              <ol className="paper-list">
                {visiblePapers.map((paper) => {
                  const saved = notesById.get(paper.id);
                  return (
                    <li key={paper.id} className="paper-row">
                      <div className="paper-row-main">
                        <div className="paper-meta-line">
                          <span className="paper-year">{paper.year}</span>
                          <span className="meta-sep" aria-hidden="true">·</span>
                          <span>{paper.venue}</span>
                          <span className="meta-sep" aria-hidden="true">·</span>
                          <span>{TOPIC_LABELS[paper.topic]}</span>
                          {saved ? (
                            <span className={`priority-badge priority-${saved.priority}`}>
                              {PRIORITY_LABELS[saved.priority]}
                            </span>
                          ) : null}
                        </div>
                        <h3 className="paper-title">
                          <button type="button" className="title-btn" onClick={() => setInspected(paper)}>
                            {paper.title}
                          </button>
                        </h3>
                        <p className="paper-authors">{paper.authors}</p>
                        <p className="paper-summary">{paper.summary}</p>
                      </div>
                      <div className="paper-row-actions">
                        <button type="button" className="secondary-btn" onClick={() => askAboutPaper(paper)}>
                          Ask AI
                        </button>
                        <button type="button" className="text-btn" onClick={() => setInspected(paper)}>
                          Dossier
                        </button>
                        <a className="text-link" href={paper.url} target="_blank" rel="noreferrer">
                          arXiv:{paper.arxivId}
                        </a>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <aside className="reading-rail" aria-labelledby="reading-list-heading">
            <div className="rail-card">
              <div className="rail-header">
                <h2 id="reading-list-heading">Reading list</h2>
                <span className="rail-count">{notes.length}</span>
              </div>
              <p className="rail-caption">
                Ask the Research Desk to save a paper with a takeaway. Every write goes through AI Connect&apos;s
                explicit approval card before updating this list.
              </p>

              {notes.length === 0 ? (
                <div className="rail-empty">
                  <p>No saved notes yet.</p>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => {
                      setPanelOpen(true);
                      window.setTimeout(() => {
                        panelRef.current?.ask(
                          'Save PagedAttention (pagedattention-2023) as must-read with a concise note on KV-cache block paging.',
                        );
                      }, 30);
                    }}
                  >
                    Try tool approval flow
                  </button>
                </div>
              ) : (
                <>
                  <ul className="note-list">
                    {notes.map((item) => {
                      const paper = getPaperById(item.paperId);
                      return (
                        <li key={item.paperId} className="note-item">
                          <div className="note-item-head">
                            <span className={`priority-badge priority-${item.priority}`}>
                              {PRIORITY_LABELS[item.priority]}
                            </span>
                            <button
                              type="button"
                              className="text-btn danger-text"
                              aria-label={`Remove ${item.title} from reading list`}
                              onClick={() => removeNote(item.paperId)}
                            >
                              Remove
                            </button>
                          </div>
                          <p className="note-item-title">
                            {paper ? (
                              <button type="button" className="title-btn" onClick={() => setInspected(paper)}>
                                {item.title}
                              </button>
                            ) : item.title}
                          </p>
                          <p className="note-item-body">{item.note}</p>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="rail-export">
                    <button type="button" className="secondary-btn" onClick={() => void copyReadingList('md')}>
                      {copiedExport === 'md' ? 'Markdown copied' : 'Copy Markdown'}
                    </button>
                    <button type="button" className="secondary-btn" onClick={() => void copyReadingList('bib')}>
                      {copiedExport === 'bib' ? 'BibTeX copied' : 'Copy BibTeX'}
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="rail-card sdk-card">
              <h3>AI Connect capabilities used</h3>
              <ul className="capability-list">
                <li><strong>AiSearch + AiChatPanel</strong> sharing one <code>AiConnectProvider</code></li>
                <li><strong>Tool Approval gate</strong> on <code>save_reading_note</code> with custom <code>approvalDetails</code></li>
                <li><strong>Custom result cards</strong> via <code>renderToolResults</code> + arXiv link guard</li>
                <li><strong>Attachments enabled</strong> for comparing local PDFs or notes against the index</li>
                <li><strong>Dual transport:</strong> browser <code>ToolSource</code> on GitHub Pages + Streamable HTTP MCP server locally</li>
              </ul>
            </div>
          </aside>
        </div>
      </main>

      <AiChatPanel
        ref={panelRef}
        open={panelOpen}
        onOpenChange={(next) => setPanelOpen(next)}
        hideLauncher
        title="Research Desk"
        intro="Compare architectures, verify benchmark tradeoffs, or approve reading-list notes."
        placeholder="Ask about papers or compare..."
        system={SYSTEM_INSTRUCTIONS}
        {...sharedSourceProps}
        suggestions={PANEL_SUGGESTIONS}
        toolLabels={PAPER_TOOL_LABELS}
        approval={APPROVAL_POLICY}
        approvalDetails={noteApprovalDetails}
        renderToolResults={renderToolResults}
        guards={GUARD_POLICY}
        attachments={{}}
        credit
      />

      {inspected ? (
        <DossierDialog
          paper={inspected}
          existingNote={notesById.get(inspected.id)}
          onClose={() => setInspected(null)}
          onAskPaper={askAboutPaper}
          onSaveNote={upsertNote}
        />
      ) : null}
    </div>
  );
}
