// Integration tests for the stateless Streamable HTTP MCP server and discovery endpoints.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AI_CATALOG_PATH, McpToolSource } from '@tensorpass/aiconnect';
import { startPaperMcpServer } from './mcp.mjs';

test('McpToolSource lists tools, searches papers, and saves a reading note over Streamable HTTP', async (t) => {
  const { server, notesStore } = await startPaperMcpServer(0, '127.0.0.1');
  t.after(() => server.close());
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  const source = new McpToolSource(`${base}/api/mcp`);
  const tools = await source.listTools();
  assert.deepEqual(
    tools.map((tool) => tool.name),
    ['search_papers', 'get_paper', 'compare_papers', 'save_reading_note'],
  );

  const searchResult = JSON.parse(await source.callTool('search_papers', { query: 'FlashAttention' }));
  assert.equal(searchResult[0].id, 'flashattention-2022');

  const saveResult = JSON.parse(await source.callTool('save_reading_note', {
    paperId: 'flashattention-2022',
    priority: 'must-read',
    note: 'Online softmax tiling keeps memory linear in sequence length.',
  }));
  assert.equal(saveResult.saved, true);
  assert.equal(notesStore.get('flashattention-2022')?.priority, 'must-read');

  const getMethod = await fetch(`${base}/api/mcp`, { method: 'GET' });
  assert.equal(getMethod.status, 405);

  const catalog = await fetch(`${base}${AI_CATALOG_PATH}`);
  assert.equal(catalog.status, 200);
  const catalogJson = await catalog.json();
  assert.equal(catalogJson.linkset[0]['service-desc'][0].href, `${base}/mcp/server-card`);
});
