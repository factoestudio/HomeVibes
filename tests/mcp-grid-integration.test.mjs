import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const handler = require('../api/mcp.js');

function invoke(method, body = null, query = {}, headers = {}) {
  return new Promise((resolve) => {
    const req = {
      method,
      headers: { 'content-type': 'application/json', accept: 'application/json', ...headers },
      body,
      query
    };
    const out = { statusCode: 200, headers: {}, body: null };
    const res = {
      setHeader(k, v) {
        out.headers[k.toLowerCase()] = v;
      },
      status(code) {
        out.statusCode = code;
        return this;
      },
      json(data) {
        out.body = data;
        resolve(out);
        return this;
      },
      end() {
        resolve(out);
        return this;
      }
    };
    handler(req, res);
  });
}

async function main() {
  // 1. Verify tools/list advertises 6 tools including get_location_vibes
  const listRes = await invoke('POST', { jsonrpc: '2.0', id: 1, method: 'tools/list' });
  assert.equal(listRes.statusCode, 200);
  const toolNames = listRes.body.result.tools.map((t) => t.name);
  assert.equal(toolNames.length, 6);
  assert.ok(toolNames.includes('get_location_vibes'));

  // 2. Verify all 5 GTA regions by coordinates
  const regions = [
    { name: 'Toronto Union Station', lat: 43.6453, lng: -79.3806, cellId: 'GTA_C126_R081', jur: 'Toronto' },
    { name: 'Old Oakville (Halton)', lat: 43.4475, lng: -79.6667, cellId: 'GTA_C080_R036', jur: 'Halton' },
    { name: 'Square One (Peel)', lat: 43.5933, lng: -79.6441, cellId: 'GTA_C083_R069', jur: 'Peel' },
    { name: 'Unionville (York)', lat: 43.8668, lng: -79.312, cellId: 'GTA_C136_R130', jur: 'York' },
    { name: 'Downtown Oshawa (Durham)', lat: 43.8971, lng: -78.8658, cellId: 'GTA_C207_R139', jur: 'Durham' }
  ];

  for (const r of regions) {
    const resp = await invoke('POST', {
      jsonrpc: '2.0',
      id: r.name,
      method: 'tools/call',
      params: { name: 'get_location_vibes', arguments: { lat: r.lat, lng: r.lng } }
    });
    assert.equal(resp.statusCode, 200);
    const data = resp.body.result.structuredContent;
    assert.equal(data.inBounds, true, `Expected inBounds=true for ${r.name}`);
    assert.equal(data.cell.cellId, r.cellId, `Cell mismatch for ${r.name}`);
    assert.equal(data.cell.jurisdiction, r.jur, `Jurisdiction mismatch for ${r.name}`);
    for (const core of ['cafes', 'libraries', 'grocery_stores', 'gyms', 'pubs']) {
      assert.equal(typeof data.cell.vibes[core], 'number');
    }
  }

  // 3. Address lookup + HTTP GET + out-of-bounds
  const addrRes = await invoke('POST', {
    jsonrpc: '2.0',
    id: 'addr',
    method: 'tools/call',
    params: { name: 'get_location_vibes', arguments: { address: 'Union Station, Toronto' } }
  });
  assert.equal(addrRes.body.result.structuredContent.inBounds, true);
  assert.equal(addrRes.body.result.structuredContent.cell.jurisdiction, 'Toronto');

  const getRes = await invoke('GET', null, { tool: 'get_location_vibes', lat: '43.6453', lng: '-79.3806' });
  assert.equal(getRes.statusCode, 200);
  assert.equal(getRes.body.cell.cellId, 'GTA_C126_R081');

  const oobRes = await invoke('POST', {
    jsonrpc: '2.0',
    id: 'oob',
    method: 'tools/call',
    params: { name: 'get_location_vibes', arguments: { lat: 43.2557, lng: -79.8711 } }
  });
  assert.equal(oobRes.body.result.structuredContent.inBounds, false);
  assert.equal(oobRes.body.result.structuredContent.cell, null);

  // 4. Verify Streamable HTTP GET SSE returns 405 Method Not Allowed (stateless server)
  const sseRes = await invoke('GET', null, {}, { accept: 'text/event-stream' });
  assert.equal(sseRes.statusCode, 405);
  assert.equal(sseRes.headers.allow, 'POST, OPTIONS, DELETE');
  assert.equal(sseRes.body.error.code, -32000);

  const discoveryRes = await invoke('GET', null, {}, { accept: 'application/json' });
  assert.equal(discoveryRes.statusCode, 200);
  assert.equal(discoveryRes.body.status, 'ok');

  console.log('✅ All HomeVibes MCP 500m GTA grid integration checks passed!');
}

main().catch((err) => {
  console.error('❌ MCP grid integration test failed:', err);
  process.exit(1);
});
