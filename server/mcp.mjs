// Stateless Streamable HTTP MCP server for Paper Desk, plus MCP Server Card and AI Catalog discovery endpoints.
// Run locally with `npm run dev:mcp` (port 4711 by default) and set `VITE_MCP_URL=/api/mcp` to route the UI through HTTP.

import { createServer } from 'node:http';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { AI_CATALOG_PATH, AI_CATALOG_TYPE, SERVER_CARD_TYPE, isToolError } from '@tensorpass/aiconnect';
import { createPaperTools, PAPER_TOOLS } from '../src/paperTools.ts';

const DEFAULT_PORT = Number(process.env.PORT) || 4711;
const MCP_PATH = '/api/mcp';
const SERVER_CARD_PATH = '/mcp/server-card';

export function createPaperMcpHandler(notesStore = new Map()) {
  const source = createPaperTools((note) => {
    notesStore.set(note.paperId, note);
  });

  function createMcpServer() {
    const server = new Server({ name: 'aiconnect-paper-desk', version: '0.1.0' }, { capabilities: { tools: {} } });
    server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: PAPER_TOOLS }));
    server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
      const output = await source.callTool(params.name, (params.arguments ?? {}) );
      const text = typeof output === 'string' ? output : JSON.stringify(output);
      return {
        isError: isToolError(text),
        content: [{ type: 'text', text }],
      };
    });
    return server;
  }

  return async function handleRequest(request, response) {
    const host = request.headers.host ?? `127.0.0.1:${DEFAULT_PORT}`;
    const origin = `http://${host}`;
    const { pathname } = new URL(request.url ?? '/', origin);

    if (pathname === SERVER_CARD_PATH && request.method === 'GET') {
      const card = {
        serverInfo: { name: 'aiconnect-paper-desk', version: '0.1.0' },
        endpoint: `${origin}${MCP_PATH}`,
        transport: 'streamable-http',
      };
      response.writeHead(200, { 'content-type': `${SERVER_CARD_TYPE}; charset=utf-8` }).end(JSON.stringify(card));
      return;
    }

    if (pathname === AI_CATALOG_PATH && request.method === 'GET') {
      const catalog = {
        linkset: [
          {
            anchor: origin,
            'service-desc': [{ href: `${origin}${SERVER_CARD_PATH}`, type: SERVER_CARD_TYPE }],
          },
        ],
      };
      response.writeHead(200, { 'content-type': `${AI_CATALOG_TYPE}; charset=utf-8` }).end(JSON.stringify(catalog));
      return;
    }

    if (pathname === MCP_PATH) {
      if (request.method !== 'POST') {
        response.writeHead(405, { 'content-type': 'application/json', allow: 'POST' })
          .end(JSON.stringify({ error: 'Method not allowed' }));
        return;
      }
      const server = createMcpServer();
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
      response.on('close', () => {
        void transport.close();
        void server.close();
      });
      await server.connect(transport);
      await transport.handleRequest(request, response);
      return;
    }

    response.writeHead(404, { 'content-type': 'application/json' }).end(JSON.stringify({ error: 'Not found' }));
  };
}

export function startPaperMcpServer(port = DEFAULT_PORT, host = '127.0.0.1') {
  const notesStore = new Map();
  const handler = createPaperMcpHandler(notesStore);
  const httpServer = createServer((request, response) => {
    handler(request, response).catch((error) => {
      console.error(error);
      if (!response.headersSent) {
        response.writeHead(500, { 'content-type': 'application/json' })
          .end(JSON.stringify({ error: 'Internal server error' }));
      }
    });
  });
  return new Promise((resolve) => {
    httpServer.listen(port, host, () => resolve({ server: httpServer, notesStore }));
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startPaperMcpServer().then(({ server }) => {
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : DEFAULT_PORT;
    console.log(`Paper Desk MCP server listening on http://127.0.0.1:${port}${MCP_PATH}`);
  });
}
