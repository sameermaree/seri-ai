const express = require('express');
const cors = require('cors');
const http = require('http');

const BRIDGE_PORT = 3333;
const OLLAMA_HOST = '127.0.0.1';
const OLLAMA_PORT = 11434;

const app = express();
app.use(cors());
app.use(express.json());

// ── helpers ───────────────────────────────────────────────────────────────────

function ollamaRequest(method, path, body) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const options = {
      hostname: OLLAMA_HOST,
      port: OLLAMA_PORT,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
      },
    };

    console.log(`[bridge] -> ${method} http://${OLLAMA_HOST}:${OLLAMA_PORT}${path}`);

    const req = http.request(options, (res) => {
      console.log(`[bridge] <- status ${res.statusCode}`);
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        console.log(`[bridge] <- body (first 200): ${raw.slice(0, 200)}`);
        try {
          resolve({ status: res.statusCode, body: JSON.parse(raw) });
        } catch {
          resolve({ status: res.statusCode, body: raw });
        }
      });
    });

    req.on('error', (err) => {
      console.error(`[bridge] fetch error: ${err.message}`);
      reject(err);
    });

    if (payload) req.write(payload);
    req.end();
  });
}

// ── GET /tags ─────────────────────────────────────────────────────────────────

app.get('/tags', async (req, res) => {
  console.log('[bridge] GET /tags');
  try {
    const { status, body } = await ollamaRequest('GET', '/api/tags', null);
    res.status(status).json(body);
  } catch (err) {
    res.status(502).json({ error: 'Ollama Offline', detail: err.message });
  }
});

// ── POST /generate ────────────────────────────────────────────────────────────

app.post('/generate', async (req, res) => {
  console.log('[bridge] POST /generate — model:', req.body?.model);
  try {
    const { status, body } = await ollamaRequest('POST', '/api/generate', req.body);
    res.status(status).json(body);
  } catch (err) {
    res.status(502).json({ error: 'Ollama Offline', detail: err.message });
  }
});

// ── start ─────────────────────────────────────────────────────────────────────

app.listen(BRIDGE_PORT, '0.0.0.0', () => {
  console.log(`\n  Ollama Bridge running on http://0.0.0.0:${BRIDGE_PORT}`);
  console.log(`  Proxying to Ollama at http://${OLLAMA_HOST}:${OLLAMA_PORT}\n`);
  console.log(`  GET  http://localhost:${BRIDGE_PORT}/tags`);
  console.log(`  POST http://localhost:${BRIDGE_PORT}/generate\n`);
});
