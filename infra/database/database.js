// node:sqlite é nativo do Node.js v22+ — sem dependência externa
import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'farmabot.db');

let db;

// Stopwords portuguesas — removidas na extração de keywords
const STOPWORDS = new Set([
  'a', 'o', 'as', 'os', 'de', 'da', 'do', 'das', 'dos', 'em', 'no', 'na',
  'nos', 'nas', 'para', 'por', 'com', 'sem', 'sob', 'sobre', 'que', 'e',
  'ou', 'mas', 'se', 'me', 'te', 'lhe', 'meu', 'minha', 'seu', 'sua', 'um',
  'uma', 'uns', 'umas', 'eu', 'tu', 'ele', 'ela', 'nos', 'vos', 'eles',
  'elas', 'como', 'quando', 'onde', 'porque', 'pois', 'entao', 'assim',
  'tambem', 'ja', 'ainda', 'so', 'mais', 'muito', 'pouco', 'bem', 'mal',
  'nao', 'sim', 'ai', 'la', 'ca', 'ate', 'apos', 'ante', 'perante', 'desde',
  'ha', 'ter', 'ser', 'estar', 'fazer', 'ir', 'vir', 'dar', 'ver', 'saber',
  'querer', 'poder', 'dever', 'ficar', 'falar', 'tomar', 'usar', 'qual',
  'quais', 'quem', 'cujo', 'cuja', 'cujos', 'cujas', 'esse', 'essa', 'esses',
  'essas', 'este', 'esta', 'estes', 'estas', 'aquele', 'aquela', 'aqueles',
  'aquelas', 'isso', 'aquilo', 'isto',
]);

// Respostas com menos de 80 chars provavelmente são erros — não cachear
const MIN_RESPONSE_LENGTH = 80;

// Cache válido por 60 dias
const CACHE_MAX_AGE_DAYS = 60;

// Limiar mínimo de similaridade para considerar cache hit
const SIMILARITY_THRESHOLD = 0.60;

// ─── Inicialização ────────────────────────────────────────────

export function initDatabase() {
  db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;'); // melhor performance em leitura/escrita concorrente

  db.exec(`
    CREATE TABLE IF NOT EXISTS response_cache (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      original_query  TEXT    NOT NULL,
      normalized_query TEXT   NOT NULL,
      keywords        TEXT    NOT NULL,
      response        TEXT    NOT NULL,
      source          TEXT    NOT NULL,
      created_at      TEXT    DEFAULT (datetime('now', 'localtime')),
      last_used_at    TEXT    DEFAULT (datetime('now', 'localtime')),
      usage_count     INTEGER DEFAULT 1
    );
    CREATE INDEX IF NOT EXISTS idx_normalized ON response_cache(normalized_query);
  `);

  console.log('Banco de dados inicializado em:', DB_PATH);
  return db;
}

// ─── Normalização e keywords ──────────────────────────────────

export function normalizeQuery(text) {
  return text
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // remove acentos
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractKeywords(normalizedText) {
  return normalizedText
    .split(' ')
    .filter(w => w.length > 2 && !STOPWORDS.has(w));
}

// ─── Similaridade Jaccard ─────────────────────────────────────

function jaccardSimilarity(kw1, kw2) {
  const set1 = new Set(kw1);
  const set2 = new Set(kw2);

  if (set1.size === 0 || set2.size === 0) return 0;

  const intersection = [...set1].filter(w => set2.has(w)).length;
  const union = new Set([...set1, ...set2]).size;

  return intersection / union;
}

// ─── API pública ──────────────────────────────────────────────

/**
 * Busca resposta no cache local.
 * Estratégia:
 *   1. Correspondência exata na query normalizada
 *   2. Similaridade Jaccard >= SIMILARITY_THRESHOLD nas keywords
 *
 * @param {string} normalizedQuery
 * @returns {{ response: string, source: string, similarity: number } | null}
 */
export function findCachedResponse(normalizedQuery) {
  if (!db) return null;

  const inputKeywords = extractKeywords(normalizedQuery);
  if (inputKeywords.length === 0) return null;

  const ageFilter = `datetime('now', '-${CACHE_MAX_AGE_DAYS} days', 'localtime')`;

  // 1. Match exato
  const exact = db.prepare(`
    SELECT id, response, source
    FROM response_cache
    WHERE normalized_query = ?
      AND created_at >= ${ageFilter}
    ORDER BY usage_count DESC
    LIMIT 1
  `).get(normalizedQuery);

  if (exact) {
    _updateUsage(exact.id);
    return { response: exact.response, source: exact.source, similarity: 1.0 };
  }

  // 2. Similaridade — compara keywords contra até 500 entradas recentes
  const candidates = db.prepare(`
    SELECT id, keywords, response, source
    FROM response_cache
    WHERE created_at >= ${ageFilter}
    ORDER BY usage_count DESC
    LIMIT 500
  `).all();

  let bestMatch = null;
  let bestScore = SIMILARITY_THRESHOLD;

  for (const row of candidates) {
    let cachedKeywords;
    try {
      cachedKeywords = JSON.parse(row.keywords);
    } catch {
      continue;
    }

    const score = jaccardSimilarity(inputKeywords, cachedKeywords);
    if (score > bestScore) {
      bestScore = score;
      bestMatch = row;
    }
  }

  if (bestMatch) {
    _updateUsage(bestMatch.id);
    return { response: bestMatch.response, source: bestMatch.source, similarity: bestScore };
  }

  return null;
}

/**
 * Salva a resposta da IA no cache para uso futuro.
 */
export function saveCachedResponse(originalQuery, normalizedQuery, response, source) {
  if (!db) return;
  if (!response || response.length < MIN_RESPONSE_LENGTH) return;

  const keywords = JSON.stringify(extractKeywords(normalizedQuery));

  db.prepare(`
    INSERT INTO response_cache (original_query, normalized_query, keywords, response, source)
    VALUES (?, ?, ?, ?, ?)
  `).run(originalQuery, normalizedQuery, keywords, response, source);
}

function _updateUsage(id) {
  db.prepare(`
    UPDATE response_cache
    SET usage_count  = usage_count + 1,
        last_used_at = datetime('now', 'localtime')
    WHERE id = ?
  `).run(id);
}
