const { MCP_TOOLS, executeTool } = require('./_lib/tools');

const SERVER_INFO = {
  name: 'homevibes',
  version: '1.0.0',
  title: 'HomeVibes — Where Your Lifestyle Matches Home',
  websiteUrl: 'https://homevibes.app',
  description:
    'AI-powered neighborhood lifestyle matcher and real estate intelligence advisor. Match, compare, and explore neighborhoods by commute, budget, walkability, market velocity, and daily lifestyle vibes.'
};

const SUPPORTED_PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05'];

// Sliding-window in-memory rate limiter per client IP (defense-in-depth alongside Vercel WAF)
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 60;
const MAX_BATCH_SIZE = 10;
const MAX_PAYLOAD_BYTES = 32 * 1024;
const MAX_STRING_ARG_LEN = 256;
const rateBuckets = new Map();

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.headers['x-real-ip'] || req.socket?.remoteAddress || 'unknown';
}

function checkRateLimit(req, res) {
  const ip = getClientIp(req);
  const now = Date.now();
  let bucket = rateBuckets.get(ip);
  if (!bucket || now - bucket.windowStart >= RATE_LIMIT_WINDOW_MS) {
    bucket = { windowStart: now, count: 0 };
  }
  bucket.count += 1;
  rateBuckets.set(ip, bucket);

  // Prevent unbounded memory growth on warm instances
  if (rateBuckets.size > 5000) {
    for (const [k, v] of rateBuckets.entries()) {
      if (now - v.windowStart >= RATE_LIMIT_WINDOW_MS) rateBuckets.delete(k);
    }
  }

  const remaining = Math.max(0, RATE_LIMIT_MAX_REQUESTS - bucket.count);
  res.setHeader('X-RateLimit-Limit', String(RATE_LIMIT_MAX_REQUESTS));
  res.setHeader('X-RateLimit-Remaining', String(remaining));

  if (bucket.count > RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSec = Math.max(1, Math.ceil((RATE_LIMIT_WINDOW_MS - (now - bucket.windowStart)) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    res.status(429).json({
      jsonrpc: '2.0',
      id: null,
      error: { code: -32029, message: 'Rate limit exceeded. Please retry shortly.' }
    });
    return false;
  }
  return true;
}

function sanitizeToolArgs(rawArgs) {
  if (!rawArgs || typeof rawArgs !== 'object' || Array.isArray(rawArgs)) return {};
  const clean = {};
  for (const [key, val] of Object.entries(rawArgs)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    if (typeof val === 'string') {
      clean[key] = val.slice(0, MAX_STRING_ARG_LEN).replace(/[\u0000-\u001F\u007F]/g, '').trim();
    } else if (Array.isArray(val)) {
      clean[key] = val.slice(0, 20).map((item) =>
        typeof item === 'string'
          ? item.slice(0, MAX_STRING_ARG_LEN).replace(/[\u0000-\u001F\u007F]/g, '').trim()
          : item
      );
    } else if (typeof val === 'number' && Number.isFinite(val)) {
      clean[key] = val;
    } else if (typeof val === 'boolean') {
      clean[key] = val;
    }
  }
  return clean;
}

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Accept, Authorization, MCP-Protocol-Version, Mcp-Session-Id, Last-Event-ID'
  );
  res.setHeader(
    'Access-Control-Expose-Headers',
    'MCP-Protocol-Version, Mcp-Session-Id, X-RateLimit-Limit, X-RateLimit-Remaining, Retry-After'
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

function handleJsonRpcMessage(msg) {
  if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0') {
    return {
      jsonrpc: '2.0',
      id: msg?.id ?? null,
      error: { code: -32600, message: 'Invalid JSON-RPC 2.0 request' }
    };
  }

  const { id, method, params } = msg;

  // JSON-RPC notifications (no `id` field) do not return a response object
  if (id === undefined) {
    return null;
  }

  switch (method) {
    case 'initialize': {
      const requestedVersion = params?.protocolVersion;
      const negotiatedVersion = SUPPORTED_PROTOCOLS.includes(requestedVersion)
        ? requestedVersion
        : '2025-03-26';

      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: negotiatedVersion,
          capabilities: {
            tools: { listChanged: false },
            resources: { subscribe: false, listChanged: false },
            prompts: { listChanged: false }
          },
          serverInfo: SERVER_INFO,
          instructions:
            'Use HomeVibes tools to match, compare, and explore neighborhoods by lifestyle, commute time, walkability, and real estate market intelligence. Always include the returned https://homevibes.app deep links in your response so users can explore the interactive map and full neighborhood vibe profiles.'
        }
      };
    }

    case 'ping': {
      return {
        jsonrpc: '2.0',
        id,
        result: {}
      };
    }

    case 'tools/list': {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          tools: MCP_TOOLS
        }
      };
    }

    case 'tools/call': {
      const toolName = params?.name;
      const toolArgs = params?.arguments || {};

      if (!toolName) {
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32602, message: 'Missing tool name in params.name' }
        };
      }

      try {
        const data = executeTool(String(toolName).slice(0, 64), sanitizeToolArgs(toolArgs));
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [
              {
                type: 'text',
                text: JSON.stringify(data, null, 2)
              }
            ],
            structuredContent: data,
            isError: false
          }
        };
      } catch (err) {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [
              {
                type: 'text',
                text: JSON.stringify({ error: err.message })
              }
            ],
            isError: true
          }
        };
      }
    }

    case 'resources/list': {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          resources: []
        }
      };
    }

    case 'prompts/list': {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          prompts: [
            {
              name: 'find-my-neighborhood-vibe',
              title: 'Find Where Your Lifestyle Matches Home',
              description:
                'Interactive lifestyle, commute, and budget neighborhood matcher powered by HomeVibes.',
              arguments: [
                {
                  name: 'commuteDestination',
                  description: 'Where you commute to (or "remote" if working from home)',
                  required: false
                },
                {
                  name: 'budget',
                  description: 'Monthly rent or home purchase budget',
                  required: false
                }
              ]
            }
          ]
        }
      };
    }

    default: {
      return {
        jsonrpc: '2.0',
        id,
        error: {
          code: -32601,
          message: `Method not found: ${method}`
        }
      };
    }
  }
}

module.exports = async function handler(req, res) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (!checkRateLimit(req, res)) {
    return;
  }

  if (req.method === 'DELETE') {
    // MCP Streamable HTTP session termination support
    res.status(200).json({ ok: true });
    return;
  }

  if (req.method === 'GET') {
    if (req.query && req.query.tool) {
      try {
        const { tool, ...queryArgs } = req.query;
        if (typeof queryArgs.neighborhoods === 'string') {
          queryArgs.neighborhoods = queryArgs.neighborhoods.split(',').map((s) => s.trim()).filter(Boolean);
        }
        if (typeof queryArgs.mustHaveAmenities === 'string') {
          queryArgs.mustHaveAmenities = queryArgs.mustHaveAmenities.split(',').map((s) => s.trim()).filter(Boolean);
        }
        const data = executeTool(String(tool).slice(0, 64), sanitizeToolArgs(queryArgs));
        res.status(200).json(data);
      } catch (err) {
        res.status(400).json({ error: 'Invalid tool request parameters.' });
      }
      return;
    }

    const accept = String(req.headers.accept || '');
    // Per MCP Streamable HTTP spec (2025-03-26 / 2025-06-18), a stateless server that does
    // not maintain a long-lived standalone GET SSE stream MUST return 405 Method Not Allowed.
    if (accept.includes('text/event-stream') && !accept.includes('application/json')) {
      res.setHeader('Allow', 'POST, OPTIONS, DELETE');
      res.status(405).json({
        jsonrpc: '2.0',
        id: null,
        error: {
          code: -32000,
          message:
            'Method Not Allowed: This stateless MCP server does not offer a standalone GET SSE stream. Use POST for JSON-RPC 2.0 requests.'
        }
      });
      return;
    }

    // Standard discovery / health response when visiting https://homevibes.app/api/mcp in a browser
    res.status(200).json({
      status: 'ok',
      transport: 'mcp-streamable-http',
      protocolVersions: SUPPORTED_PROTOCOLS,
      serverInfo: SERVER_INFO,
      endpoint: 'https://www.homevibes.app/api/mcp',
      connectPage: 'https://www.homevibes.app/connect',
      tools: MCP_TOOLS.map((t) => ({
        name: t.name,
        title: t.title,
        description: t.description,
        readOnly: t.annotations?.readOnlyHint ?? true
      }))
    });
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed. Use POST for JSON-RPC 2.0 or GET for server info.' });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    if (Buffer.byteLength(body, 'utf8') > MAX_PAYLOAD_BYTES) {
      res.status(413).json({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32600, message: 'Payload too large' }
      });
      return;
    }
    try {
      body = JSON.parse(body);
    } catch (err) {
      res.status(400).json({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: 'Parse error: Invalid JSON payload' }
      });
      return;
    }
  }

  if (Array.isArray(body)) {
    if (body.length > MAX_BATCH_SIZE) {
      res.status(400).json({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32600, message: `Batch size exceeds limit of ${MAX_BATCH_SIZE}` }
      });
      return;
    }
    const responses = body.map(handleJsonRpcMessage).filter(Boolean);
    if (responses.length === 0) {
      res.status(202).end();
      return;
    }
    res.setHeader('Content-Type', 'application/json');
    res.status(200).json(responses);
    return;
  }

  if (body && typeof body === 'object' && !Array.isArray(body) && !body.jsonrpc && body.tool) {
    try {
      const data = executeTool(String(body.tool).slice(0, 64), sanitizeToolArgs(body.arguments || body));
      res.status(200).json(data);
    } catch (err) {
      res.status(400).json({ error: 'Invalid tool request parameters.' });
    }
    return;
  }

  const response = handleJsonRpcMessage(body);
  if (response === null) {
    // Notification (e.g. notifications/initialized) -> HTTP 202 Accepted
    res.status(202).end();
    return;
  }

  res.setHeader('Content-Type', 'application/json');
  res.status(200).json(response);
};
