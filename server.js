import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import fetch from 'node-fetch';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDatabase, findCachedResponse, saveCachedResponse, normalizeQuery } from './infra/database/database.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

// ─── Segurança: cabeçalhos HTTP ───────────────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc:  ["'self'"],
      scriptSrc:   ["'self'"],
      styleSrc:    ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc:     ["'self'", 'https://fonts.gstatic.com'],
      connectSrc:  ["'self'"],
      imgSrc:      ["'self'", 'data:'],
      objectSrc:   ["'none'"],
      upgradeInsecureRequests: [],
    },
  },
  crossOriginEmbedderPolicy: false, // permite Google Fonts
}));

// ─── Segurança: rate limiting ─────────────────────────────────
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas requisições. Aguarde alguns minutos e tente novamente.' },
});
app.use('/api/', apiLimiter);

// ─── CORS: apenas mesma origem ────────────────────────────────
const allowedOrigin = process.env.ALLOWED_ORIGIN || `http://localhost:${process.env.PORT || 3000}`;
app.use(cors({
  origin: allowedOrigin,
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type'],
}));

// ─── Body parser com limite ───────────────────────────────────
app.use(express.json({ limit: '16kb' }));

// ─── Arquivos estáticos ───────────────────────────────────────
app.use(express.static(__dirname));

// ─── Banco de dados ───────────────────────────────────────────
initDatabase();

// ─── Handler principal de chat ────────────────────────────────
async function handleChat(req, res) {
  const { messages, systemPrompt } = req.body;

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Corpo da requisição inválido.' });
  }

  const userMessage = messages.at(-1)?.content ?? '';
  if (typeof userMessage !== 'string' || userMessage.trim().length === 0) {
    return res.status(400).json({ error: 'Mensagem do usuário inválida.' });
  }

  const normalized = normalizeQuery(userMessage);

  // ── 1. Verificar cache local (mini-IA) ─────────────────────
  const cached = findCachedResponse(normalized);
  if (cached) {
    console.log(`[cache] hit (similaridade ${(cached.similarity * 100).toFixed(0)}%) — origem original: ${cached.source}`);
    return res.json({ reply: cached.response });
  }

  // ── 2. Gemini (primário — chave gratuita) ─────────────────
  if (process.env.GEMINI_API_KEY) {
    try {
      const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
      const geminiMessages = messages.map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: geminiMessages,
            generationConfig: { maxOutputTokens: parseInt(process.env.GEMINI_MAX_TOKENS || '1000') },
          }),
        }
      );

      if (response.ok) {
        const data  = await response.json();
        const reply = data.candidates?.[0]?.content?.parts?.map(p => p.text ?? '').join('') ?? '';
        saveCachedResponse(userMessage, normalized, reply, 'gemini');
        console.log('[gemini] resposta obtida e salva no cache.');
        return res.json({ reply });
      }

      console.error('[gemini] erro HTTP:', response.status);
    } catch (err) {
      console.error('[gemini] falha na requisição:', err.message);
    }
  }

  // ── 3. Anthropic (secundário) ──────────────────────────────
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': process.env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model:      process.env.ANTHROPIC_MODEL      || 'claude-sonnet-4-20250514',
          max_tokens: parseInt(process.env.ANTHROPIC_MAX_TOKENS || '1000'),
          system:     systemPrompt,
          messages,
        }),
      });

      if (response.ok) {
        const data  = await response.json();
        const reply = data.content?.map(b => b.text ?? '').join('') ?? '';
        saveCachedResponse(userMessage, normalized, reply, 'anthropic');
        console.log('[anthropic] resposta obtida e salva no cache.');
        return res.json({ reply });
      }

      console.error('[anthropic] erro HTTP:', response.status);
    } catch (err) {
      console.error('[anthropic] falha na requisição:', err.message);
    }
  }

  // ── 4. OpenAI (fallback) ───────────────────────────────────
  if (process.env.OPENAI_API_KEY) {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model:      process.env.OPENAI_MODEL      || 'gpt-4o',
          max_tokens: parseInt(process.env.OPENAI_MAX_TOKENS || '1000'),
          messages:   [{ role: 'system', content: systemPrompt }, ...messages],
        }),
      });

      if (response.ok) {
        const data  = await response.json();
        const reply = data.choices?.[0]?.message?.content ?? '';
        saveCachedResponse(userMessage, normalized, reply, 'openai');
        console.log('[openai] resposta obtida e salva no cache.');
        return res.json({ reply });
      }

      console.error('[openai] erro HTTP:', response.status);
    } catch (err) {
      console.error('[openai] falha na requisição:', err.message);
    }
  }

  return res.status(503).json({ error: 'Nenhum provedor de IA disponível no momento. Verifique as chaves no arquivo .env.' });
}

// ─── Rotas ────────────────────────────────────────────────────
app.post('/api/chat',           handleChat);
app.post('/api/chat/anthropic', handleChat); // compatibilidade retroativa
app.post('/api/chat/openai',    handleChat); // compatibilidade retroativa

app.get('/api/health', (_req, res) => {
  res.json({
    status:    'online',
    gemini:    !!process.env.GEMINI_API_KEY,
    anthropic: !!process.env.ANTHROPIC_API_KEY,
    openai:    !!process.env.OPENAI_API_KEY,
  });
});

// ─── Start ────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
  console.log(`GEMINI_API_KEY    : ${process.env.GEMINI_API_KEY    ? 'configurada' : 'nao configurada'} (primário/gratuito)`);
  console.log(`ANTHROPIC_API_KEY : ${process.env.ANTHROPIC_API_KEY ? 'configurada' : 'nao configurada'}`);
  console.log(`OPENAI_API_KEY    : ${process.env.OPENAI_API_KEY    ? 'configurada' : 'nao configurada'}`);
});
