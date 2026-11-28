/**
 * Utilities for decoding embedded/escaped JSON blobs and formatting Data Graph JSON payloads.
 */

const HTML_ENTITY_MAP: Record<string, string> = {
  '&quot;': '"',
  '&#34;': '"',
  '&#x22;': '"',
  '&#39;': "'",
  '&#x27;': "'",
  '&apos;': "'",
  '&lt;': '<',
  '&gt;': '>',
  '&amp;': '&'
};

const HTML_ENTITY_RE = /&(?:quot|#34|#x22|#39|#x27|apos|lt|gt|amp);/gi;

export function decodeHtmlEntities(text: string): string {
  return text.replace(HTML_ENTITY_RE, (entity) => HTML_ENTITY_MAP[entity.toLowerCase()] ?? entity);
}

function tryJsonParse(text: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

/**
 * Attempts to decode a single string that contains embedded JSON (raw JSON object/array,
 * double-encoded JSON string, HTML-entity-encoded JSON, or URL-encoded JSON).
 */
function tryDecodeJsonString(raw: string): { decoded: true; value: unknown } | { decoded: false } {
  const trimmed = raw.trim();
  if (trimmed.length < 2) return { decoded: false };

  // 1. Direct JSON object or array string: '{"a":1}' or '[1,2]'
  if (
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']'))
  ) {
    const direct = tryJsonParse(trimmed);
    if (direct.ok && direct.value !== null && typeof direct.value === 'object') {
      return { decoded: true, value: direct.value };
    }
  }

  // 2. Double-encoded JSON string: '"{\"a\":1}"'
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    const unwrapped = tryJsonParse(trimmed);
    if (unwrapped.ok && typeof unwrapped.value === 'string') {
      const inner = tryDecodeJsonString(unwrapped.value);
      if (inner.decoded) return inner;
    }
  }

  // 3. HTML-entity-encoded JSON: '{&quot;a&quot;:1}'
  if (HTML_ENTITY_RE.test(trimmed)) {
    HTML_ENTITY_RE.lastIndex = 0;
    const unescaped = decodeHtmlEntities(trimmed).trim();
    if (unescaped !== trimmed) {
      const htmlParsed = tryDecodeJsonString(unescaped);
      if (htmlParsed.decoded) return htmlParsed;
    }
  }

  // 4. URL-encoded JSON: '%7B%22a%22%3A1%7D' or '%5B...%5D'
  if (/^%(?:7b|5b)/i.test(trimmed)) {
    try {
      const urlDecoded = decodeURIComponent(trimmed).trim();
      if (urlDecoded !== trimmed) {
        const urlParsed = tryDecodeJsonString(urlDecoded);
        if (urlParsed.decoded) return urlParsed;
      }
    } catch {
      // Ignore invalid URI sequences.
    }
  }

  // 5. Backslash-escaped JSON object/array: '{\"a\":1}'
  if (trimmed.includes('\\"') && (trimmed.startsWith('{') || trimmed.startsWith('['))) {
    const unescaped = trimmed
      .replace(/\\"/g, '"')
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '\r')
      .replace(/\\t/g, '\t')
      .replace(/\\\\/g, '\\');
    const parsed = tryJsonParse(unescaped);
    if (parsed.ok && parsed.value !== null && typeof parsed.value === 'object') {
      return { decoded: true, value: parsed.value };
    }
  }

  return { decoded: false };
}

export interface DecodePayloadResult {
  value: unknown;
  decodedCount: number;
}

/**
 * Recursively decodes embedded/stringified/escaped/HTML-encoded/URL-encoded JSON strings
 * inside a Data Graph payload (such as Salesforce Data Cloud `json_blob__c` fields).
 */
export function decodeEmbeddedJsonPayload(value: unknown, maxDepth = 16): DecodePayloadResult {
  let decodedCount = 0;

  function walk(node: unknown, depth: number): unknown {
    if (depth > maxDepth || node === null || node === undefined) {
      return node;
    }

    if (typeof node === 'string') {
      const attempt = tryDecodeJsonString(node);
      if (attempt.decoded) {
        decodedCount += 1;
        return walk(attempt.value, depth + 1);
      }
      return node;
    }

    if (Array.isArray(node)) {
      let changed = false;
      const next = node.map((item) => {
        const mapped = walk(item, depth + 1);
        if (mapped !== item) changed = true;
        return mapped;
      });
      return changed ? next : node;
    }

    if (typeof node === 'object') {
      const rec = node as Record<string, unknown>;
      let changed = false;
      const entries: Array<[string, unknown]> = [];
      for (const [k, v] of Object.entries(rec)) {
        const mapped = walk(v, depth + 1);
        if (mapped !== v) changed = true;
        entries.push([k, mapped]);
      }
      return changed ? Object.fromEntries(entries) : node;
    }

    return node;
  }

  return {
    value: walk(value, 0),
    decodedCount
  };
}

export function formatJsonPayload(
  value: unknown,
  mode: 'beautify' | 'compact',
  indent: 2 | 4 = 2
): string {
  try {
    return mode === 'compact' ? JSON.stringify(value) : JSON.stringify(value, null, indent);
  } catch {
    return String(value);
  }
}
