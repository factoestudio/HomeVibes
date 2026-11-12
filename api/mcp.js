const { MCP_TOOLS, executeTool } = require('./_lib/tools');

const SERVER_INFO = {
  name: 'homevibes-gta-neighborhood-advisor',
  version: '1.0.0',
  title: 'HomeVibes — Toronto & GTA Neighborhood Vibe & Real Estate Advisor',
  websiteUrl: 'https://homevibes.app',
  description:
    'Match, compare, and research 25+ Greater Toronto Area (GTA) neighborhoods by commute, budget, walkability, 2026 market intelligence, and lifestyle vibes.'
};

const SUPPORTED_PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05'];

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Accept, Authorization, MCP-Protocol-Version, Mcp-Session-Id, Last-Event-ID'
  );
  res.setHeader('Access-Control-Expose-Headers', 'MCP-Protocol-Version, Mcp-Session-Id');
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
            'Use HomeVibes tools to match, compare, and explore Toronto & GTA neighborhoods by lifestyle, commute time, walkability, and 2026 real estate prices. Always include the returned https://homevibes.app deep links in your response so users can explore the interactive map and neighborhood profiles.'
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
        const data = executeTool(toolName, toolArgs);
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
              name: 'find-my-toronto-neighborhood',
              title: 'Find My Ideal Toronto / GTA Neighborhood',
              description:
                'Interactive lifestyle, commute, and budget matcher for the Greater Toronto Area.',
              arguments: [
                {
                  name: 'commuteDestination',
                  description: 'Where you commute to (e.g. Downtown Toronto, North York, Mississauga, or remote)',
                  required: false
                },
                {
                  name: 'budget',
                  description: 'Monthly rent or purchase budget in CAD',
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

  if (req.method === 'DELETE') {
    // MCP Streamable HTTP session termination support
    res.status(200).json({ ok: true });
    return;
  }

  if (req.method === 'GET') {
    const accept = String(req.headers.accept || '');
    // If a client opens a GET stream expecting SSE and not JSON, return a clean SSE endpoint event & close gracefully
    if (accept.includes('text/event-stream') && !accept.includes('application/json')) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.status(200);
      res.write(`: HomeVibes MCP Streamable HTTP Server ready\n\n`);
      res.end();
      return;
    }

    // Standard discovery / health response when visiting https://homevibes.app/api/mcp in a browser
    res.status(200).json({
      status: 'ok',
      transport: 'mcp-streamable-http',
      protocolVersions: SUPPORTED_PROTOCOLS,
      serverInfo: SERVER_INFO,
      endpoint: 'https://homevibes.app/api/mcp',
      connectPage: 'https://homevibes.app/connect',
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
    const responses = body.map(handleJsonRpcMessage).filter(Boolean);
    if (responses.length === 0) {
      res.status(202).end();
      return;
    }
    res.setHeader('Content-Type', 'application/json');
    res.status(200).json(responses);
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
