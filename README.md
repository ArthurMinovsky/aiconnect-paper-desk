# Paper Desk — Built with TensorPass AI Connect

An AI Research Paper & Reading Desk powered by [`@tensorpass/aiconnect`](https://github.com/tensorpass/aiconnect) and `@tensorpass/aiconnect-react`. Visitors search, compare, and save reading notes on 12 landmark AI systems, alignment, and agent papers using their own ChatGPT, Claude, Gemini, or OpenRouter account — with zero site-owned API keys and zero per-answer inference cost.

- **Live demo (GitHub Pages):** https://arthurminovsky.github.io/aiconnect-paper-desk/
- **AI Connect SDK:** https://github.com/tensorpass/aiconnect

## AI Connect Features Exercised

- **Shared provider across two modules:** `AiSearch` (top research query bar) and `AiChatPanel` (slide-over Research Desk) share one `AiConnectProvider` and `ConnectButton`.
- **Imperative handoff (`AiModuleHandle`):** Clicking **Ask AI** on any paper row or dossier opens `AiChatPanel` and dispatches a contextual query via `panelRef.current?.ask(...)`.
- **Tool approval gate + custom `approvalDetails`:** Three read-only tools (`search_papers`, `get_paper`, `compare_papers`) run automatically (`readOnlyHint: true`), while `save_reading_note` (`readOnlyHint: false`) requires explicit visitor approval via a custom approval card displaying the target paper, priority badge, and note before updating the Reading List.
- **Custom result cards (`renderToolResults`):** Papers cited by the model render beneath each answer with one-click dossier inspection and direct arXiv links.
- **Guards & Attachments:** `guards={{ allowedLinkHosts: ['arxiv.org'] }}` restricts outbound links to arXiv paper pages; `attachments={{}}` allows attaching local PDFs or notes to compare against the curated index.
- **Dual transport (browser `ToolSource` + Streamable HTTP MCP server):** Runs serverless on GitHub Pages via an in-browser `ToolSource`, and includes a stateless Streamable HTTP MCP server (`server/mcp.mjs`) with `/.well-known/ai-catalog.json` and `/mcp/server-card` discovery endpoints for local or server-hosted runs.
- **Synchronized theming & OAuth callback:** Light/Dark toggle syncs `data-aic-theme` and overrides `--aic-*` tokens; `callback.html` runs `finishSignIn()` from `@tensorpass/aiconnect/callback` for OpenRouter/TensorPass web sign-in.

## Run Locally

Requires Node.js 24+ (or Node.js 22.18+ with native TypeScript stripping; tested on Node.js 26).

```bash
npm install
npm run dev
```

Open `http://localhost:4710`.

### Optional: Run with the Local Streamable HTTP MCP Server

```bash
# Terminal 1: start the MCP server on http://127.0.0.1:4711/api/mcp
npm run dev:mcp

# Terminal 2: point the Vite dev server to the HTTP MCP endpoint
VITE_MCP_URL=/api/mcp npm run dev
```

### Optional: Enable TensorPass Free Answers

Set `VITE_TENSORPASS_SITE_KEY=tpk_...` in `.env.local` (create one with `npx @tensorpass/aiconnect site-key <domain>`). Without a site key, visitors connect via AI Wallet or sign in directly with OpenRouter.

## Verification

```bash
npm run typecheck
npm test
npm run build
```

## License

Apache-2.0
