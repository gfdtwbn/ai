import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3001);
const API_BASE_URL = (process.env.ASYNTAI_API_BASE_URL || 'https://johnsnow-api3.vercel.app').trim();
const DEFAULT_ENDPOINT = (process.env.ASYNTAI_API_ENDPOINT || '/ai/asyntai').trim();
const HTTP_METHOD = (process.env.ASYNTAI_HTTP_METHOD || 'GET').trim().toUpperCase();
const API_AUTH_TOKEN = (process.env.ASYNTAI_API_AUTH_TOKEN || '').trim();
const REQUEST_TIMEOUT_MS = Number(process.env.ASYNTAI_TIMEOUT_MS || 30000);
const IMAGE_TIMEOUT_MS = Math.max(REQUEST_TIMEOUT_MS, 45000);

const CHAT_MODEL_ENDPOINTS = {
  asyntai: DEFAULT_ENDPOINT,
  honcho: '/ai/honcho',
  claudehaiku: '/ai/claudehaiku',
  gpt5: '/ai/gpt5',
  deepseekv3: '/ai/deepseekv3',
  deepseekv2: '/ai/deepseekv2',
  gemini: '/ai/gemini',
  kaylleno: '/ai/kaylleno',
  llama4: '/ai/llama4',
  unlimited: '/ai/unlimited',
  feelbetter: '/ai/feelbetter',
  gita: '/ai/gita',
};

const IMAGE_MODEL_CONFIGS = {
  'img-pollinations': {
    endpoint: 'https://image.pollinations.ai',
    driver: 'pollinations',
    upstreamModel: 'flux',
  },
  'img-flux2': {
    endpoint: '/image/flux2',
    driver: 'flux2',
  },
  'img-flux2-klein': {
    endpoint: '/image/aiart',
    driver: 'aiart',
    upstreamModel: 'flux2_klein',
  },
  'img-realvis': {
    endpoint: '/image/aiart',
    driver: 'aiart',
    upstreamModel: 'realvis_lighting',
  },
  'img-juggernaut': {
    endpoint: '/image/aiart',
    driver: 'aiart',
    upstreamModel: 'juggernaut_lighting',
  },
  'img-disney': {
    endpoint: '/image/aiart',
    driver: 'aiart',
    upstreamModel: 'disney_cartoon_sdxl',
  },
};

const TOOL_CONFIGS = {
  'tool-translate': { endpoint: '/tools/googletranslate', kind: 'tool' },
  'tool-currency': { endpoint: '/tools/currencyconverter', kind: 'tool' },
  'tool-news': { endpoint: '/search/googlenews', kind: 'tool' },
  'tool-wiki': { endpoint: '/search/wikipedia', kind: 'tool' },
  'tool-screenshot': { endpoint: '/tools/screenshot', kind: 'tool', isMedia: true },
  'tool-shorturl': { endpoint: '/tools/shorturl', kind: 'tool' },
  'tool-github': { endpoint: '/stalk/github', kind: 'tool' },
  'tool-deezer': { endpoint: '/search/deezer', kind: 'tool' },
  'tool-soundcloud': { endpoint: '/music/soundcloud', kind: 'tool' },
  'tool-font': { endpoint: '/search/font', kind: 'tool' },
  'tool-tempmail': { endpoint: 'https://api.mail.tm', kind: 'tool', isMailTm: true },
  'tool-hinglish': { endpoint: '/fun/text', kind: 'tool' },
  'tool-calendar': { endpoint: '/canvas/calendar', kind: 'tool', isMedia: true },
  'tool-weather': { endpoint: 'https://api.open-meteo.com', kind: 'tool', driver: 'weather' },
  'tool-dictionary': { endpoint: 'https://api.dictionaryapi.dev', kind: 'tool', driver: 'dictionary' },
  'tool-crypto': { endpoint: 'https://api.coingecko.com', kind: 'tool', driver: 'crypto' },
  'tool-hackernews': { endpoint: 'https://hn.algolia.com', kind: 'tool', driver: 'hackernews' },
  'tool-qrcode': { endpoint: 'local://qrcode', kind: 'tool', driver: 'qrcode' },
  'tool-passgen': { endpoint: 'local://passgen', kind: 'tool', driver: 'passgen' },
  'tool-quote': { endpoint: 'https://dummyjson.com', kind: 'tool', driver: 'quote' },
};

const VALID_RATIOS = new Set(['1:1', '9:16', '16:9', '3:4', '4:3', '2:3', '3:2']);
const VALID_SCREENSHOT_MODES = new Set(['desktop', 'tablet', 'mobile']);
const VALID_MONTHS = new Set([
  'year',
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
]);

const app = express();

app.use(cors());
app.use(express.json({ limit: '2mb' }));

function isKnownModel(modelId) {
  if (typeof modelId !== 'string') return false;
  return (
    Object.prototype.hasOwnProperty.call(CHAT_MODEL_ENDPOINTS, modelId) ||
    Object.prototype.hasOwnProperty.call(IMAGE_MODEL_CONFIGS, modelId) ||
    Object.prototype.hasOwnProperty.call(TOOL_CONFIGS, modelId)
  );
}

function resolveModelConfig(modelId) {
  if (typeof modelId === 'string') {
    if (Object.prototype.hasOwnProperty.call(IMAGE_MODEL_CONFIGS, modelId)) {
      return {
        kind: 'image',
        modelId,
        ...IMAGE_MODEL_CONFIGS[modelId],
      };
    }
    if (Object.prototype.hasOwnProperty.call(TOOL_CONFIGS, modelId)) {
      return {
        kind: 'tool',
        modelId,
        ...TOOL_CONFIGS[modelId],
      };
    }
    if (Object.prototype.hasOwnProperty.call(CHAT_MODEL_ENDPOINTS, modelId)) {
      return {
        kind: 'chat',
        modelId,
        endpoint: CHAT_MODEL_ENDPOINTS[modelId],
      };
    }
  }
  return {
    kind: 'chat',
    modelId: 'asyntai',
    endpoint: CHAT_MODEL_ENDPOINTS.asyntai,
  };
}

const RATIO_DIMENSIONS = {
  '1:1': { width: 1024, height: 1024 },
  '16:9': { width: 1280, height: 720 },
  '9:16': { width: 720, height: 1280 },
  '4:3': { width: 1024, height: 768 },
  '3:4': { width: 768, height: 1024 },
  '3:2': { width: 1200, height: 800 },
  '2:3': { width: 800, height: 1200 },
};

function buildPollinationsUrl(prompt, modelName = 'flux', ratio = '1:1', seed = '') {
  const dims = RATIO_DIMENSIONS[ratio] || RATIO_DIMENSIONS['1:1'];
  const params = new URLSearchParams({
    model: modelName,
    width: String(dims.width),
    height: String(dims.height),
    nologo: 'true',
  });
  if (seed) params.set('seed', String(seed));
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${params.toString()}`;
}

const WEATHER_CODE_LABELS = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snow',
  73: 'Moderate snow',
  75: 'Heavy snow',
  80: 'Rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  95: 'Thunderstorm',
};

async function runUnlimitedTool(modelId, text, option, signal) {
  switch (modelId) {
    case 'tool-weather': {
      const city = text.trim() || 'New Delhi';
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
      const geoRes = await fetch(geoUrl, { signal });
      const geoJson = await geoRes.json();
      const loc = geoJson?.results?.[0];
      if (!loc) {
        return { reply: `Could not find a location matching "${city}".` };
      }

      const forecastUrl =
        `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}` +
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`;
      const wRes = await fetch(forecastUrl, { signal });
      const w = await wRes.json();
      const cur = w?.current || {};
      const cond = WEATHER_CODE_LABELS[cur.weather_code] || 'Clear / Variable';
      const place = [loc.name, loc.admin1, loc.country].filter(Boolean).join(', ');

      const daily = w?.daily || {};
      const dates = daily.time || [];
      const maxTemps = daily.temperature_2m_max || [];
      const minTemps = daily.temperature_2m_min || [];
      const codes = daily.weather_code || [];

      const rows = dates.map((d, i) => {
        const label = WEATHER_CODE_LABELS[codes[i]] || '—';
        return `| ${d} | ${label} | ${minTemps[i]}°C | ${maxTemps[i]}°C |`;
      });

      return {
        reply: [
          `### Weather for ${place}`,
          `- **Condition:** ${cond}\n- **Temperature:** ${cur.temperature_2m}°C (Feels like ${cur.apparent_temperature}°C)\n- **Humidity:** ${cur.relative_humidity_2m}%\n- **Wind:** ${cur.wind_speed_10m} km/h`,
          rows.length > 0
            ? `| Date | Condition | Low | High |\n| :--- | :--- | :--- | :--- |\n${rows.join('\n')}`
            : '',
        ]
          .filter(Boolean)
          .join('\n\n'),
      };
    }

    case 'tool-dictionary': {
      const word = text.trim().split(/\s+/)[0] || '';
      if (!word) return { reply: 'Please enter an English word to look up.' };
      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
        { signal }
      );
      if (!res.ok) {
        return { reply: `No dictionary definition found for "${word}".` };
      }
      const json = await res.json();
      const entry = Array.isArray(json) ? json[0] : null;
      if (!entry) return { reply: `No definition found for "${word}".` };

      const phonetic =
        entry.phonetic ||
        entry.phonetics?.find((p) => p?.text)?.text ||
        '';
      const audio = entry.phonetics?.find((p) => p?.audio)?.audio || undefined;
      const meanings = (entry.meanings || []).slice(0, 3).map((m) => {
        const defs = (m.definitions || [])
          .slice(0, 2)
          .map((d, idx) => `${idx + 1}. ${d.definition}${d.example ? `\n   *Example:* "${d.example}"` : ''}`)
          .join('\n');
        const syns =
          Array.isArray(m.synonyms) && m.synonyms.length > 0
            ? `\n*Synonyms:* ${m.synonyms.slice(0, 5).join(', ')}`
            : '';
        return `**${m.partOfSpeech}**\n${defs}${syns}`;
      });

      return {
        reply: `### ${entry.word} ${phonetic ? `\`${phonetic}\`` : ''}\n\n${meanings.join('\n\n')}`,
        audio,
      };
    }

    case 'tool-crypto': {
      const raw = text.trim().toLowerCase();
      const aliasMap = {
        btc: 'bitcoin',
        eth: 'ethereum',
        sol: 'solana',
        doge: 'dogecoin',
        xrp: 'ripple',
        ada: 'cardano',
        bnb: 'binancecoin',
        ton: 'the-open-network',
        matic: 'matic-network',
        ltc: 'litecoin',
      };
      const requested = raw
        ? raw
            .split(/[\s,]+/)
            .filter(Boolean)
            .map((t) => aliasMap[t] || t)
        : ['bitcoin', 'ethereum', 'solana', 'ripple', 'dogecoin'];

      const ids = Array.from(new Set(requested)).slice(0, 8).join(',');
      const url = `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(ids)}&vs_currencies=usd,inr&include_24hr_change=true`;
      const res = await fetch(url, {
        headers: { Accept: 'application/json', 'User-Agent': 'HeartAI/1.0' },
        signal,
      });
      const json = await res.json();
      const keys = Object.keys(json || {});
      if (keys.length === 0) {
        return {
          reply: `No cryptocurrency data found for "${text}". Try \`bitcoin\`, \`ethereum\`, \`solana\`, or \`btc eth\`.`,
        };
      }

      const rows = keys.map((coin) => {
        const info = json[coin];
        const usd = typeof info?.usd === 'number' ? `$${info.usd.toLocaleString()}` : '—';
        const inr = typeof info?.inr === 'number' ? `₹${info.inr.toLocaleString('en-IN')}` : '—';
        const chg =
          typeof info?.usd_24h_change === 'number'
            ? `${info.usd_24h_change >= 0 ? '+' : ''}${info.usd_24h_change.toFixed(2)}%`
            : '—';
        return `| ${coin} | ${usd} | ${inr} | ${chg} |`;
      });

      return {
        reply: `### Live Crypto Prices (CoinGecko)\n\n| Coin | USD | INR | 24h Change |\n| :--- | :--- | :--- | :--- |\n${rows.join('\n')}`,
      };
    }

    case 'tool-hackernews': {
      const query = text.trim() || 'AI';
      const url = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=8`;
      const res = await fetch(url, { signal });
      const json = await res.json();
      const hits = Array.isArray(json?.hits) ? json.hits : [];
      if (hits.length === 0) {
        return { reply: `No Hacker News stories found for "${query}".` };
      }
      const lines = hits.map((h, i) => {
        const link = h.url || `https://news.ycombinator.com/item?id=${h.objectID}`;
        return `${i + 1}. [${h.title || 'Untitled'}](${link}) — ${h.points ?? 0} pts · ${h.num_comments ?? 0} comments`;
      });
      return {
        reply: `### Hacker News for "${query}"\n\n${lines.join('\n')}`,
      };
    }

    case 'tool-qrcode': {
      const content = text.trim();
      if (!content) {
        return { reply: 'Please enter a URL or text to encode as a QR code.' };
      }
      const dataUrl = await QRCode.toDataURL(content, {
        width: 512,
        margin: 2,
        color: { dark: '#1F1E1B', light: '#FFFFFF' },
      });
      return {
        reply: `Generated QR Code for \`${content}\``,
        images: [dataUrl],
      };
    }

    case 'tool-passgen': {
      const length = Math.min(64, Math.max(8, Number(option) || 16));
      const charset =
        'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*()-_=+';
      const bytes = crypto.randomBytes(length);
      let password = '';
      for (let i = 0; i < length; i += 1) {
        password += charset[bytes[i] % charset.length];
      }
      const uuid = crypto.randomUUID();
      const hexToken = crypto.randomBytes(24).toString('hex');
      const inputHash = text.trim()
        ? crypto.createHash('sha256').update(text.trim()).digest('hex')
        : null;

      return {
        reply: [
          `### Generated Security Credentials`,
          `- **Strong Password (${length} chars):** \`${password}\``,
          `- **UUID v4:** \`${uuid}\``,
          `- **API Secret (48 hex):** \`${hexToken}\``,
          inputHash ? `- **SHA-256 of input:** \`${inputHash}\`` : '',
        ]
          .filter(Boolean)
          .join('\n'),
      };
    }

    case 'tool-quote': {
      const res = await fetch('https://dummyjson.com/quotes/random', { signal });
      const q = await res.json();
      if (!q?.quote) {
        return { reply: 'Could not fetch a quote right now.' };
      }
      return {
        reply: `> "${q.quote}"\n\n— **${q.author || 'Unknown'}**`,
      };
    }

    default:
      return null;
  }
}

function makeBaseUrl(endpoint) {
  const base = API_BASE_URL.endsWith('/') ? API_BASE_URL : `${API_BASE_URL}/`;
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
  return new URL(normalizedEndpoint, base);
}

function parseCurrencyQuery(input) {
  const cleaned = input.trim();
  const match = cleaned.match(
    /^(\d+(?:\.\d+)?)\s*([a-zA-Z]{2,10})\s+(?:to|in|->|=)\s+([a-zA-Z]{2,10})$/i
  );
  if (match) {
    return {
      amount: match[1],
      from: match[2].toUpperCase(),
      to: match[3].toUpperCase(),
    };
  }
  const pairMatch = cleaned.match(/^([a-zA-Z]{2,10})\s+(?:to|in)\s+([a-zA-Z]{2,10})$/i);
  if (pairMatch) {
    return {
      amount: '1',
      from: pairMatch[1].toUpperCase(),
      to: pairMatch[2].toUpperCase(),
    };
  }
  return null;
}

function normalizeUrlInput(input) {
  const trimmed = input.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function buildUpstreamUrl(text, resolved, ratio = '1:1', option = '') {
  const targetUrl = makeBaseUrl(resolved.endpoint);

  if (resolved.kind === 'image') {
    const params = new URLSearchParams(targetUrl.search);
    params.set('prompt', text);
    if (resolved.driver === 'aiart') {
      params.set('model', resolved.upstreamModel);
      params.set('ratio', VALID_RATIOS.has(ratio) ? ratio : '1:1');
    }
    targetUrl.search = params.toString();
    return targetUrl;
  }

  if (resolved.kind === 'tool') {
    const params = new URLSearchParams();
    switch (resolved.modelId) {
      case 'tool-translate': {
        params.set('action', 'tts');
        params.set('text', text);
        params.set('from', 'auto');
        params.set('to', option || 'hi');
        params.set('autoTranslate', 'true');
        break;
      }
      case 'tool-currency': {
        const parsed = parseCurrencyQuery(text);
        if (parsed) {
          params.set('amount', parsed.amount);
          params.set('from', parsed.from);
          params.set('to', parsed.to);
        } else {
          params.set('amount', '1');
          params.set('from', 'USD');
          params.set('to', 'INR');
        }
        break;
      }
      case 'tool-news': {
        params.set('query', text);
        break;
      }
      case 'tool-wiki': {
        params.set('query', text);
        params.set('limit', '5');
        break;
      }
      case 'tool-screenshot': {
        params.set('url', normalizeUrlInput(text));
        params.set('mode', VALID_SCREENSHOT_MODES.has(option) ? option : 'desktop');
        break;
      }
      case 'tool-shorturl': {
        params.set('url', normalizeUrlInput(text));
        break;
      }
      case 'tool-github': {
        params.set('username', text.replace(/^@/, '').trim());
        break;
      }
      case 'tool-deezer': {
        params.set('query', text);
        params.set('limit', '5');
        break;
      }
      case 'tool-soundcloud': {
        params.set('query', text);
        params.set('limit', '5');
        break;
      }
      case 'tool-font': {
        params.set('query', text);
        break;
      }
      case 'tool-hinglish': {
        params.set('text', text);
        break;
      }
      case 'tool-calendar': {
        const candidate = (option || text || 'year').trim().toLowerCase();
        if (candidate === 'year' || !VALID_MONTHS.has(candidate)) {
          params.set('mode', 'year');
        } else {
          params.set('mode', 'month');
          params.set('month', candidate);
        }
        break;
      }
    }
    targetUrl.search = params.toString();
    return targetUrl;
  }

  if (HTTP_METHOD === 'GET' && typeof text === 'string') {
    const params = new URLSearchParams(targetUrl.search);
    params.set('text', text);
    targetUrl.search = params.toString();
  }

  return targetUrl;
}

function buildUpstreamHeaders(method = HTTP_METHOD) {
  const headers = {
    Accept: 'application/json',
  };

  if (API_AUTH_TOKEN) {
    headers.Authorization = API_AUTH_TOKEN.startsWith('Bearer ')
      ? API_AUTH_TOKEN
      : `Bearer ${API_AUTH_TOKEN}`;
  }

  if (method !== 'GET') {
    headers['Content-Type'] = 'application/json';
  }

  return headers;
}

function extractReplyFromPayload(parsed) {
  if (!parsed || typeof parsed !== 'object') return '';

  const candidates = [
    parsed?.data?.reply,
    parsed?.data?.answer,
    parsed?.result,
    parsed?.reply,
    parsed?.answer,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) {
      const trimmed = candidate.trim();
      const lower = trimmed.toLowerCase();
      if (
        lower === 'no response received' ||
        lower.startsWith('<!doctype html') ||
        lower.startsWith('<html')
      ) {
        continue;
      }
      return candidate;
    }
  }
  return '';
}

function extractImagesFromPayload(parsed) {
  if (!parsed || typeof parsed !== 'object') return [];
  const data = parsed.data;
  if (!data || typeof data !== 'object') return [];

  if (Array.isArray(data.images)) {
    return data.images.filter((u) => typeof u === 'string' && u.trim());
  }

  const urls = [];
  if (typeof data.image_url === 'string' && data.image_url.trim()) {
    urls.push(data.image_url.trim());
  } else if (typeof data.image_base64 === 'string' && data.image_base64.trim()) {
    const b64 = data.image_base64.trim();
    urls.push(b64.startsWith('data:') ? b64 : `data:image/webp;base64,${b64}`);
  }
  return urls;
}

const MAIL_TM_BASE = 'https://api.mail.tm';
const mailTmSessions = new Map(); // email -> { token, password, expiresAt }

function randomString(len = 10) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

async function createMailTmAccount() {
  const domainsRes = await fetch(`${MAIL_TM_BASE}/domains`, {
    headers: { Accept: 'application/json' },
  });
  if (!domainsRes.ok) {
    throw new Error(`Mail.tm domains lookup failed (${domainsRes.status}).`);
  }
  const domainsJson = await domainsRes.json();
  const members = Array.isArray(domainsJson?.['hydra:member'])
    ? domainsJson['hydra:member']
    : Array.isArray(domainsJson)
      ? domainsJson
      : [];
  const activeDomain =
    members.find((d) => d?.isActive !== false && !d?.isPrivate && d?.domain)?.domain ||
    members[0]?.domain;

  if (!activeDomain) {
    throw new Error('No active Mail.tm domains available.');
  }

  const address = `heart_${randomString(9)}@${activeDomain}`;
  const password = `Ht!${randomString(14)}`;

  const accountRes = await fetch(`${MAIL_TM_BASE}/accounts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ address, password }),
  });
  if (!accountRes.ok) {
    const errText = await accountRes.text();
    throw new Error(`Mail.tm account creation failed (${accountRes.status}): ${errText}`);
  }

  const tokenRes = await fetch(`${MAIL_TM_BASE}/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ address, password }),
  });
  if (!tokenRes.ok) {
    throw new Error(`Mail.tm authentication failed (${tokenRes.status}).`);
  }
  const tokenJson = await tokenRes.json();
  const token = tokenJson?.token;
  if (!token) {
    throw new Error('Mail.tm did not return an auth token.');
  }

  const durationMinutes = 60;
  const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000).toISOString();
  mailTmSessions.set(address.toLowerCase(), { token, password, expiresAt });

  return {
    email: address,
    token,
    expiresAt,
    durationMinutes,
    provider: 'mail.tm',
  };
}

async function fetchMailTmInbox(email, providedToken = '') {
  const session = mailTmSessions.get(email.toLowerCase());
  const token = (providedToken || session?.token || '').trim();
  if (!token) {
    throw new Error(
      'Session token missing for this Mail.tm address. Please generate a fresh temporary email.'
    );
  }

  const listRes = await fetch(`${MAIL_TM_BASE}/messages`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });

  if (!listRes.ok) {
    throw new Error(`Mail.tm inbox fetch failed (${listRes.status}).`);
  }

  const listJson = await listRes.json();
  const summaries = Array.isArray(listJson?.['hydra:member'])
    ? listJson['hydra:member']
    : Array.isArray(listJson)
      ? listJson
      : [];

  // Fetch full content of up to 10 most recent messages in parallel
  const fullMessages = await Promise.all(
    summaries.slice(0, 10).map(async (item) => {
      try {
        const msgRes = await fetch(`${MAIL_TM_BASE}/messages/${encodeURIComponent(item.id)}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        });
        if (msgRes.ok) {
          return await msgRes.json();
        }
      } catch {
        // Fallback to summary if individual fetch fails
      }
      return item;
    })
  );

  const normalized = fullMessages.map((msg, idx) => {
    const fromObj = msg?.from;
    const from =
      typeof fromObj === 'string'
        ? fromObj
        : fromObj?.name
          ? `${fromObj.name} <${fromObj.address || ''}>`
          : fromObj?.address || 'Unknown sender';
    const subject = msg?.subject || '(No subject)';
    const htmlStr = Array.isArray(msg?.html) ? msg.html.join('\n') : msg?.html || '';
    const rawBody =
      typeof msg?.text === 'string' && msg.text.trim()
        ? msg.text
        : typeof msg?.intro === 'string' && msg.intro.trim()
          ? msg.intro
          : stripHtmlTags(htmlStr);
    const cleanBody = rawBody.trim();
    const otps = extractOtpsFromText(subject, cleanBody);
    const links = extractLinksFromText(`${cleanBody} ${htmlStr}`);

    return {
      id: String(msg?.id || `mailtm-${idx}`),
      from: String(from),
      subject: String(subject),
      text: cleanBody,
      receivedAt: msg?.createdAt || new Date().toISOString(),
      otps,
      links,
    };
  });

  const detectedOtps = Array.from(new Set(normalized.flatMap((m) => m.otps)));
  return {
    email,
    total: normalized.length,
    detectedOtps,
    messages: normalized,
  };
}

function stripHtmlTags(html) {
  if (typeof html !== 'string') return '';
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractOtpsFromText(subject = '', body = '') {
  const combined = `${subject}\n${body}`;
  const found = new Set();

  // 1. Contextual OTP phrases (highest confidence, supports 4-8 digits or dashed codes like 123-456)
  const contextPatterns = [
    /(?:otp|verification\s*code|verify\s*code|passcode|pin|security\s*code|auth(?:entication)?\s*code|one[-\s]?time\s*password|login\s*code|confirmation\s*code|code)\s*(?:is|:|=|-)?\s*([A-Z0-9]{2,3}-\d{4,6}|\d{4,8})\b/gi,
    /\b(\d{4,8})\s+(?:is\s+your|is\s+the)\s+(?:otp|verification\s*code|passcode|security\s*code|code)\b/gi,
  ];

  for (const regex of contextPatterns) {
    let m;
    while ((m = regex.exec(combined)) !== null) {
      if (m[1]) {
        const clean = m[1].replace(/\s+/g, '').trim();
        if (!/^202[4-9]$/.test(clean)) {
          found.add(clean);
        }
      }
    }
  }

  // 2. Fallback standalone 4-8 digit codes if subject/body mentions verification/otp
  if (
    found.size === 0 &&
    /\b(?:otp|verify|verification|code|passcode|confirm|login|2fa|auth)\b/i.test(combined)
  ) {
    const digitMatches = combined.match(/\b\d{4,8}\b/g) || [];
    for (const code of digitMatches) {
      if (/^202[4-9]$/.test(code) || /^19\d{2}$/.test(code)) continue;
      found.add(code);
    }
  }

  return Array.from(found);
}

function extractLinksFromText(text = '') {
  const matches = text.match(/https?:\/\/[^\s<>"')]+/gi) || [];
  const unique = [];
  for (const link of matches) {
    const cleaned = link.replace(/[.,;!?]+$/, '');
    if (!unique.includes(cleaned)) unique.push(cleaned);
  }
  return unique.slice(0, 4);
}

function formatToolResult(modelId, parsed, inputText, option) {
  const d = parsed?.data ?? parsed;

  switch (modelId) {
    case 'tool-translate': {
      const tr = d?.translate;
      const translatedText = tr?.text || d?.text_tts || '';
      const fromLang = tr?.from?.name || d?.from?.name || 'Auto';
      const toLang = tr?.to?.name || d?.to?.name || (option || 'Target');
      const pron = tr?.pronunciation ? `\n\n*Pronunciation:* ${tr.pronunciation}` : '';
      const audio =
        typeof d?.audio_base64 === 'string' && d.audio_base64.trim()
          ? `data:audio/mp3;base64,${d.audio_base64.trim()}`
          : undefined;
      return {
        reply: `**Translation (${fromLang} → ${toLang})**\n\n${translatedText}${pron}`,
        audio,
      };
    }

    case 'tool-currency': {
      if (!d || typeof d.result === 'undefined') {
        return { reply: 'Could not convert that currency pair.' };
      }
      return {
        reply: `**${d.amount} ${d.from} = ${d.result} ${d.to}**\n\nExchange Rate: \`1 ${d.from} = ${d.rate} ${d.to}\``,
      };
    }

    case 'tool-news': {
      const articles = Array.isArray(d?.articles) ? d.articles.slice(0, 10) : [];
      if (articles.length === 0) {
        return { reply: `No news articles found for "${inputText}".` };
      }
      const lines = articles.map((a, idx) => {
        const title = a.title || 'Untitled';
        const source = a.source ? ` · *${a.source}*` : '';
        const date = a.pubDate ? ` (${a.pubDate.replace(' GMT', '')})` : '';
        return `${idx + 1}. [${title}](${a.url})${source}${date}`;
      });
      return {
        reply: `### Top News for "${d.query || inputText}"\n\n${lines.join('\n')}`,
      };
    }

    case 'tool-wiki': {
      const groups = Array.isArray(d?.results) ? d.results : [];
      if (groups.length === 0) {
        return { reply: `No Wikipedia results found for "${inputText}".` };
      }
      const sections = groups.slice(0, 5).map((g) => {
        const items = (g.results || []).slice(0, 3).map(
          (item) => `- [${item.title}](${item.url})${item.description ? ` — ${item.description}` : ''}`
        );
        return `**${g.flag || ''} ${g.language}**\n${items.join('\n')}`;
      });
      return {
        reply: `### Wikipedia Results for "${d.query || inputText}"\n\n${sections.join('\n\n')}`,
      };
    }

    case 'tool-shorturl': {
      if (!d?.short_url) {
        return { reply: 'Could not shorten that URL.' };
      }
      return {
        reply: `**Shortened URL (${d.source || 'TinyURL'})**\n\n- Short Link: [${d.short_url}](${d.short_url})\n- Original: ${d.original_url}`,
      };
    }

    case 'tool-github': {
      const id = parsed?.identity;
      const prof = parsed?.profile;
      const stats = parsed?.stats;
      if (!id?.username) {
        return { reply: `GitHub user "${inputText}" not found.` };
      }
      return {
        reply: [
          `### [${id.name || id.username}](${id.profile_url}) (\`@${id.username}\`)`,
          prof?.bio && prof.bio !== '-' ? `> ${prof.bio}` : '',
          `| Metric | Value |\n| :--- | :--- |\n| Repositories | ${stats?.public_repos ?? 0} |\n| Followers | ${stats?.followers ?? 0} |\n| Following | ${stats?.following ?? 0} |\n| Company | ${prof?.company && prof.company !== '-' ? prof.company : '—'} |\n| Location | ${prof?.location && prof.location !== '-' ? prof.location : '—'} |`,
        ]
          .filter(Boolean)
          .join('\n\n'),
        images: id.avatar ? [id.avatar] : undefined,
      };
    }

    case 'tool-deezer': {
      const results = Array.isArray(d?.results) ? d.results : [];
      if (results.length === 0) {
        return { reply: `No tracks found on Deezer for "${inputText}".` };
      }
      const firstPreview = results.find((r) => typeof r.preview === 'string' && r.preview)?.preview;
      const lines = results.slice(0, 5).map((r, i) => {
        const mins = Math.floor((r.duration || 0) / 60);
        const secs = String((r.duration || 0) % 60).padStart(2, '0');
        return `${i + 1}. **${r.title}** — ${r.artist} (*${r.album}*, ${mins}:${secs})${r.preview ? ` · [30s Preview](${r.preview})` : ''}`;
      });
      return {
        reply: `### Deezer Results for "${d.query || inputText}"\n\n${lines.join('\n')}`,
        audio: firstPreview,
      };
    }

    case 'tool-soundcloud': {
      const tracks = Array.isArray(d?.tracks) ? d.tracks : [];
      if (tracks.length === 0) {
        return { reply: `No tracks found on SoundCloud for "${inputText}".` };
      }
      const lines = tracks.slice(0, 5).map(
        (t, i) =>
          `${i + 1}. [${t.title}](${t.permalink_url}) — ${t.artist || 'Unknown'} (${t.duration_formatted || '—'})`
      );
      return {
        reply: `### SoundCloud Tracks for "${d.query || inputText}"\n\n${lines.join('\n')}`,
      };
    }

    case 'tool-font': {
      const fonts = Array.isArray(d?.results) ? d.results.slice(0, 6) : [];
      if (fonts.length === 0) {
        return { reply: `No fonts found on DaFont for "${inputText}".` };
      }
      const lines = fonts.map(
        (f, i) =>
          `${i + 1}. **${f.name}** by ${f.author || 'Unknown'} — ${f.license || ''} (${f.downloads || ''}) · [Download](${f.download})`
      );
      return {
        reply: `### Fonts matching "${d.query || inputText}"\n\n${lines.join('\n')}`,
      };
    }

    case 'tool-hinglish': {
      return {
        reply: d?.indian_slang || d?.result || 'Could not convert text.',
      };
    }

    default:
      return { reply: JSON.stringify(d, null, 2) };
  }
}

app.get('/api/tempmail', async (req, res) => {
  const action = typeof req.query.action === 'string' ? req.query.action : 'inbox';
  const email = typeof req.query.email === 'string' ? req.query.email.trim() : '';
  const token = typeof req.query.token === 'string' ? req.query.token.trim() : '';

  if (action === 'inbox' && !email) {
    return res.status(400).json({
      success: false,
      error: 'Email address is required to check inbox.',
    });
  }

  try {
    if (action === 'generate') {
      const account = await createMailTmAccount();
      return res.json({
        success: true,
        action: 'generate',
        email: account.email,
        token: account.token,
        expiresAt: account.expiresAt,
        durationMinutes: account.durationMinutes,
        provider: account.provider,
        messages: [],
        detectedOtps: [],
      });
    }

    const inbox = await fetchMailTmInbox(email, token);
    return res.json({
      success: true,
      action: 'inbox',
      email: inbox.email,
      total: inbox.total,
      detectedOtps: inbox.detectedOtps,
      messages: inbox.messages,
      checkedAt: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(502).json({
      success: false,
      error: err instanceof Error ? err.message : 'Mail.tm request failed.',
    });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'asyntai-proxy',
    chatModels: Object.keys(CHAT_MODEL_ENDPOINTS),
    imageModels: Object.keys(IMAGE_MODEL_CONFIGS),
    tools: Object.keys(TOOL_CONFIGS),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/media', async (req, res) => {
  const modelId = typeof req.query.model === 'string' ? req.query.model : '';
  const text = typeof req.query.text === 'string' ? req.query.text : '';
  const option = typeof req.query.option === 'string' ? req.query.option : '';
  const ratio = typeof req.query.ratio === 'string' ? req.query.ratio : '1:1';
  const seed = typeof req.query.seed === 'string' ? req.query.seed : '';

  const resolved = resolveModelConfig(modelId);
  const isPollinations = resolved.kind === 'image' && resolved.driver === 'pollinations';
  const isMediaTool = resolved.kind === 'tool' && resolved.isMedia;

  if (!isPollinations && !isMediaTool) {
    return res.status(400).json({ success: false, error: 'Invalid media tool.' });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 35000);
  try {
    const upstreamUrl = isPollinations
      ? buildPollinationsUrl(text, resolved.upstreamModel, ratio, seed)
      : buildUpstreamUrl(text, resolved, '1:1', option).toString();
    const upstreamRes = await fetch(upstreamUrl, {
      headers: { 'User-Agent': 'HeartAI/1.0' },
      signal: controller.signal,
    });
    if (!upstreamRes.ok) {
      return res.status(upstreamRes.status).send('Failed to fetch media.');
    }
    const contentType = upstreamRes.headers.get('content-type') || 'image/png';
    const buf = Buffer.from(await upstreamRes.arrayBuffer());
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.send(buf);
  } catch {
    return res.status(502).send('Error loading media.');
  } finally {
    clearTimeout(timeout);
  }
});

app.get('/api/status', async (req, res) => {
  const shouldProbe = req.query.probe === 'true';
  const resolved = resolveModelConfig(req.query.model);
  const configured = Boolean(API_BASE_URL && resolved.endpoint);

  const configSummary = {
    configured,
    proxyActive: true,
    method: resolved.kind === 'chat' ? HTTP_METHOD : 'GET',
    endpointPath: resolved.endpoint,
    activeModel: resolved.modelId,
    availableModels: [
      ...Object.keys(CHAT_MODEL_ENDPOINTS),
      ...Object.keys(IMAGE_MODEL_CONFIGS),
      ...Object.keys(TOOL_CONFIGS),
    ],
    hasAuthToken: Boolean(API_AUTH_TOKEN),
    supportsMultiTurnMemory: false,
    supportsStreaming: false,
    timeoutMs: resolved.kind === 'image' ? IMAGE_TIMEOUT_MS : REQUEST_TIMEOUT_MS,
  };

  if (!shouldProbe) {
    return res.json({
      success: true,
      connection: configured ? 'configured' : 'unconfigured',
      config: configSummary,
      checkedAt: new Date().toISOString(),
    });
  }

  const probeTarget =
    resolved.kind === 'chat'
      ? resolved
      : { kind: 'chat', modelId: 'asyntai', endpoint: CHAT_MODEL_ENDPOINTS.asyntai };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), Math.min(REQUEST_TIMEOUT_MS, 15000));

  try {
    const url = buildUpstreamUrl('ping', probeTarget);
    const startedAt = Date.now();
    const response = await fetch(url.toString(), {
      method: HTTP_METHOD,
      headers: buildUpstreamHeaders(HTTP_METHOD),
      signal: controller.signal,
    });
    const latencyMs = Date.now() - startedAt;

    if (!response.ok) {
      return res.json({
        success: false,
        connection: 'error',
        httpStatus: response.status,
        latencyMs,
        message: `Upstream API returned HTTP ${response.status}`,
        config: configSummary,
        checkedAt: new Date().toISOString(),
      });
    }

    const rawText = await response.text();
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return res.json({
        success: false,
        connection: 'error',
        latencyMs,
        message: 'Upstream API returned invalid JSON',
        config: configSummary,
        checkedAt: new Date().toISOString(),
      });
    }

    const reply = extractReplyFromPayload(parsed);
    const valid = parsed?.success !== false && Boolean(reply);
    return res.json({
      success: valid,
      connection: valid ? 'connected' : 'error',
      latencyMs,
      message: valid
        ? resolved.kind === 'chat'
          ? `Connected to ${resolved.modelId} API`
          : `Proxy & upstream reachable (${resolved.modelId} ready)`
        : 'Unexpected response format from API',
      config: configSummary,
      checkedAt: new Date().toISOString(),
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return res.json({
      success: false,
      connection: 'error',
      message: isTimeout ? 'Connection probe timed out' : 'Unable to reach AI API',
      config: configSummary,
      checkedAt: new Date().toISOString(),
    });
  } finally {
    clearTimeout(timeout);
  }
});

async function handleChatProxy(req, res) {
  const rawText = req.method === 'GET' ? req.query.text : req.body?.text;
  const rawModel = req.method === 'GET' ? req.query.model : req.body?.model;
  const rawRatio = req.method === 'GET' ? req.query.ratio : req.body?.ratio;
  const rawOption = req.method === 'GET' ? req.query.option : req.body?.option;

  const text = typeof rawText === 'string' ? rawText.trim() : '';
  const ratio = typeof rawRatio === 'string' && VALID_RATIOS.has(rawRatio) ? rawRatio : '1:1';
  const option = typeof rawOption === 'string' ? rawOption.trim() : '';

  if (typeof rawModel === 'string' && rawModel.trim() && !isKnownModel(rawModel.trim())) {
    return res.status(400).json({
      success: false,
      code: 'INVALID_MODEL',
      error: `Unsupported model "${rawModel}".`,
    });
  }

  const resolved = resolveModelConfig(
    typeof rawModel === 'string' ? rawModel.trim() : undefined
  );

  // Allow empty text for zero-arg tools like tempmail, calendar, crypto, passgen, quote
  const allowEmptyText =
    resolved.modelId === 'tool-tempmail' ||
    resolved.modelId === 'tool-calendar' ||
    resolved.modelId === 'tool-crypto' ||
    resolved.modelId === 'tool-passgen' ||
    resolved.modelId === 'tool-quote';

  if (!text && !allowEmptyText) {
    return res.status(400).json({
      success: false,
      code: 'MISSING_TEXT',
      error: 'Prompt text cannot be empty.',
    });
  }

  if (!API_BASE_URL || !resolved.endpoint) {
    return res.status(500).json({
      success: false,
      code: 'NOT_CONFIGURED',
      error: 'AI API endpoint is not configured on the server.',
    });
  }

  if (resolved.modelId === 'tool-currency' && !parseCurrencyQuery(text)) {
    return res.status(400).json({
      success: false,
      code: 'INVALID_INPUT',
      error: 'Please enter a conversion like "100 USD to INR" or "1 BTC to USD".',
    });
  }

  const timeoutLimit = resolved.kind === 'image' ? IMAGE_TIMEOUT_MS : REQUEST_TIMEOUT_MS;
  const upstreamMethod = resolved.kind === 'chat' ? HTTP_METHOD : 'GET';

  const controller = new AbortController();
  let clientDisconnected = false;
  let timedOut = false;

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutLimit);

  res.on('close', () => {
    if (!res.writableFinished) {
      clientDisconnected = true;
      controller.abort();
    }
  });

  try {
    // Dedicated Mail.tm handler for tool-tempmail
    if (resolved.modelId === 'tool-tempmail') {
      if (text.includes('@')) {
        const inbox = await fetchMailTmInbox(text.trim(), option);
        const otpBanner =
          inbox.detectedOtps.length > 0
            ? `**Detected OTP:** \`${inbox.detectedOtps.join('`, `')}\`\n\n`
            : '';
        const lines = inbox.messages.map((m, i) => {
          const otpTag = m.otps.length > 0 ? ` — **OTP:** \`${m.otps.join(', ')}\`` : '';
          return `${i + 1}. **${m.subject}** from \`${m.from}\`${otpTag}\n   ${m.text}`;
        });
        const reply =
          inbox.messages.length === 0
            ? `Inbox for \`${inbox.email}\` is currently empty. Listening for incoming messages and OTPs...`
            : `### Inbox for \`${inbox.email}\`\n\n${otpBanner}${lines.join('\n\n')}`;

        return res.status(200).json({
          statusCode: 200,
          success: true,
          kind: 'tool',
          model: 'tool-tempmail',
          data: {
            message: text,
            reply,
            tempMail: {
              email: inbox.email,
              provider: 'mail.tm',
              messages: inbox.messages,
              detectedOtps: inbox.detectedOtps,
            },
          },
          timestamp: new Date().toISOString(),
        });
      }

      const account = await createMailTmAccount();
      return res.status(200).json({
        statusCode: 200,
        success: true,
        kind: 'tool',
        model: 'tool-tempmail',
        data: {
          message: text,
          reply: `**Temporary Email Ready (Mail.tm)**\n\n- Address: \`${account.email}\`\n- Valid for: ${account.durationMinutes} minutes\n\nAuto-checking inbox below for incoming messages and OTPs.`,
          tempMail: {
            email: account.email,
            token: account.token,
            expiresAt: account.expiresAt,
            durationMinutes: account.durationMinutes,
            provider: 'mail.tm',
            messages: [],
            detectedOtps: [],
          },
        },
        timestamp: new Date().toISOString(),
      });
    }

    // Free unlimited image generation via Pollinations
    if (resolved.kind === 'image' && resolved.driver === 'pollinations') {
      const seed = String(Math.floor(Math.random() * 1_000_000));
      const directUrl = buildPollinationsUrl(text, resolved.upstreamModel, ratio, seed);
      const probeRes = await fetch(directUrl, {
        headers: { 'User-Agent': 'HeartAI/1.0' },
        signal: controller.signal,
      });
      if (!probeRes.ok) {
        return res.status(probeRes.status).json({
          success: false,
          code: 'UPSTREAM_ERROR',
          error: `Image generator returned HTTP ${probeRes.status}.`,
        });
      }
      const mediaParams = new URLSearchParams({
        model: resolved.modelId,
        text,
        ratio,
        seed,
      });
      return res.status(200).json({
        statusCode: 200,
        success: true,
        kind: 'image',
        model: resolved.modelId,
        upstreamModel: `Pollinations ${resolved.upstreamModel}`,
        ratio,
        data: {
          message: text,
          reply: `Generated image for "${text}"`,
          images: [`/api/media?${mediaParams.toString()}`],
        },
        timestamp: new Date().toISOString(),
      });
    }

    // Free unlimited built-in & public utility tools
    if (resolved.kind === 'tool' && resolved.driver) {
      const toolOut = await runUnlimitedTool(
        resolved.modelId,
        text,
        option,
        controller.signal
      );
      if (toolOut) {
        return res.status(200).json({
          statusCode: 200,
          success: true,
          kind: 'tool',
          model: resolved.modelId,
          data: {
            message: text,
            reply: toolOut.reply,
            images: toolOut.images,
            audio: toolOut.audio,
          },
          timestamp: new Date().toISOString(),
        });
      }
    }

    const targetUrl = buildUpstreamUrl(text, resolved, ratio, option);

    // For binary image tools (screenshot, calendar), verify upstream and serve via /api/media
    if (resolved.kind === 'tool' && resolved.isMedia) {
      const upstreamRes = await fetch(targetUrl.toString(), {
        method: 'GET',
        signal: controller.signal,
      });

      if (!upstreamRes.ok) {
        return res.status(upstreamRes.status).json({
          success: false,
          code: 'UPSTREAM_ERROR',
          error: `Tool returned HTTP ${upstreamRes.status}.`,
        });
      }

      const contentType = upstreamRes.headers.get('content-type') || '';
      if (!contentType.startsWith('image/')) {
        return res.status(502).json({
          success: false,
          code: 'INVALID_MEDIA',
          error: 'Expected an image response from this tool.',
        });
      }

      const mediaParams = new URLSearchParams({
        model: resolved.modelId,
        text,
        option,
      });
      const mediaUrl = `/api/media?${mediaParams.toString()}`;
      const label =
        resolved.modelId === 'tool-screenshot'
          ? `Screenshot of ${normalizeUrlInput(text)} (${option || 'desktop'})`
          : `Indian Calendar 2026 (${option || text || 'year'})`;

      return res.status(200).json({
        statusCode: 200,
        success: true,
        kind: 'image',
        model: resolved.modelId,
        data: {
          message: text || option || 'calendar',
          reply: label,
          images: [mediaUrl],
        },
        timestamp: new Date().toISOString(),
      });
    }

    const fetchOptions = {
      method: upstreamMethod,
      headers: buildUpstreamHeaders(upstreamMethod),
      signal: controller.signal,
    };

    if (upstreamMethod !== 'GET') {
      fetchOptions.body = JSON.stringify({ text });
    }

    const upstreamRes = await fetch(targetUrl.toString(), fetchOptions);
    const bodyText = await upstreamRes.text();

    let parsed;
    try {
      parsed = JSON.parse(bodyText);
    } catch {
      return res.status(502).json({
        success: false,
        code: 'INVALID_JSON',
        error: 'The service returned an unreadable response.',
      });
    }

    if (!upstreamRes.ok || parsed?.success === false) {
      return res.status(upstreamRes.ok ? 502 : upstreamRes.status).json({
        success: false,
        code: 'UPSTREAM_ERROR',
        error:
          typeof parsed?.message === 'string' && parsed.message
            ? parsed.message
            : typeof parsed?.error === 'string' && parsed.error
              ? parsed.error
              : `The service returned an error (status ${upstreamRes.status}).`,
      });
    }

    if (resolved.kind === 'tool') {
      const formatted = formatToolResult(resolved.modelId, parsed, text, option);
      return res.status(200).json({
        statusCode: parsed.statusCode ?? 200,
        success: true,
        kind: 'tool',
        model: resolved.modelId,
        data: {
          message: text,
          reply: formatted.reply,
          images: formatted.images,
          audio: formatted.audio,
          tempMail: formatted.tempMail,
        },
        timestamp: parsed.timestamp ?? new Date().toISOString(),
      });
    }

    if (resolved.kind === 'image') {
      const images = extractImagesFromPayload(parsed);
      if (images.length === 0) {
        return res.status(502).json({
          success: false,
          code: 'EMPTY_REPLY',
          error: 'The image generator returned no images.',
        });
      }

      const upstreamModel =
        typeof parsed?.data?.model === 'string'
          ? parsed.data.model
          : resolved.upstreamModel;

      return res.status(200).json({
        statusCode: parsed.statusCode ?? 200,
        success: true,
        kind: 'image',
        model: resolved.modelId,
        upstreamModel,
        ratio: typeof parsed?.data?.ratio === 'string' ? parsed.data.ratio : ratio,
        data: {
          message: text,
          reply: `Generated image for "${text}"`,
          images,
        },
        timestamp: parsed.timestamp ?? new Date().toISOString(),
      });
    }

    const reply = extractReplyFromPayload(parsed);
    if (!reply) {
      return res.status(502).json({
        success: false,
        code: 'EMPTY_REPLY',
        error: 'The AI service returned an empty reply.',
      });
    }

    const upstreamModel =
      typeof parsed?.data?.model === 'string'
        ? parsed.data.model
        : typeof parsed?.model === 'string'
          ? parsed.model
          : undefined;

    return res.status(200).json({
      statusCode: parsed.statusCode ?? 200,
      success: true,
      kind: 'chat',
      model: resolved.modelId,
      upstreamModel,
      data: {
        message:
          typeof parsed?.data?.message === 'string'
            ? parsed.data.message
            : typeof parsed?.data?.question === 'string'
              ? parsed.data.question
              : text,
        reply,
      },
      timestamp: parsed.timestamp ?? new Date().toISOString(),
    });
  } catch (err) {
    if (clientDisconnected) {
      return;
    }
    if (timedOut || (err instanceof Error && err.name === 'AbortError')) {
      return res.status(504).json({
        success: false,
        code: 'TIMEOUT',
        error: 'The request timed out while waiting for the service.',
      });
    }
    return res.status(502).json({
      success: false,
      code: 'NETWORK_ERROR',
      error: 'Could not connect to the API service.',
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

app.get('/api/chat', handleChatProxy);
app.post('/api/chat', handleChatProxy);

// Serve built frontend in production
const distDir = path.resolve(__dirname, '..', 'dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`[Asyntai Server] Listening on http://localhost:${PORT}`);
});
