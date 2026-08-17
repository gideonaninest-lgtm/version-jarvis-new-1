// ARIA backend proxy
// Holds your Anthropic API key server-side (never in the app) and forwards
// chat requests from the ARIA frontend to Claude.
//
// Run locally:
//   cd server
//   npm install
//   ANTHROPIC_API_KEY=sk-ant-xxxx npm start
//
// Deploy anywhere that runs Node (Render, Railway, Fly.io, a Vercel
// serverless function, your own VPS). Set ANTHROPIC_API_KEY as an
// environment variable on that platform — never commit it to code.

const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.ARIA_MODEL || 'claude-sonnet-4-6';

app.post('/api/aria-chat', async (req, res) => {
  if (!ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: 'Server missing ANTHROPIC_API_KEY env var.' });
  }

  const { system, messages } = req.body || {};
  if (!Array.isArray(messages)) {
    return res.status(400).json({ error: 'messages[] required' });
  }

  try {
    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 300,
        system: system || undefined,
        messages
      })
    });

    const data = await upstream.json();
    if (!upstream.ok) {
      console.error('Anthropic API error:', data);
      return res.status(upstream.status).json({ error: data.error?.message || 'Upstream error' });
    }

    const textBlock = (data.content || []).find((b) => b.type === 'text');
    const reply = textBlock ? textBlock.text : '';
    res.json({ reply });
  } catch (err) {
    console.error('Proxy error:', err);
    res.status(500).json({ error: 'Proxy failed to reach Anthropic API' });
  }
});

app.get('/health', (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`ARIA backend listening on :${PORT}`));
