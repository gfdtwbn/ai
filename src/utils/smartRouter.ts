import type { AIModelId } from '../config/models';
import type { AttachmentFile } from '../types/chat';

export interface SmartRouteDecision {
  modelId: AIModelId;
  reason: string;
  rewrittenPrompt?: string;
  toolOption?: string;
  imageRatio?: string;
}

const LANGUAGE_MAP: Record<string, string> = {
  hindi: 'hi',
  hi: 'hi',
  english: 'en',
  en: 'en',
  spanish: 'es',
  es: 'es',
  french: 'fr',
  fr: 'fr',
  german: 'de',
  de: 'de',
  japanese: 'ja',
  ja: 'ja',
  korean: 'ko',
  ko: 'ko',
  arabic: 'ar',
  ar: 'ar',
  russian: 'ru',
  ru: 'ru',
  portuguese: 'pt',
  pt: 'pt',
  indonesian: 'id',
  id: 'id',
};

const MONTH_LIST = [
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
];

export function selectSmartModelForQuery(
  rawPrompt: string,
  attachments: AttachmentFile[] = []
): SmartRouteDecision {
  const trimmed = rawPrompt.trim();
  const lower = trimmed.toLowerCase();

  // 1. Currency conversion: e.g. "100 USD to INR" or "convert 50 eur in usd"
  const currencyMatch = trimmed.match(
    /(?:convert\s+)?(\d+(?:\.\d+)?)\s*([a-zA-Z]{2,10})\s+(?:to|in|->|=)\s+([a-zA-Z]{2,10})\b/i
  );
  if (currencyMatch) {
    return {
      modelId: 'tool-currency',
      reason: 'Detected currency/crypto conversion',
      rewrittenPrompt: `${currencyMatch[1]} ${currencyMatch[2].toUpperCase()} to ${currencyMatch[3].toUpperCase()}`,
    };
  }

  // 2. Website Screenshot: e.g. "screenshot https://example.com"
  const screenshotMatch = trimmed.match(
    /(?:screenshot|capture(?:\s+page|\s+website)?)\s+(?:of\s+)?(https?:\/\/\S+|[a-zA-Z0-9-]+\.[a-zA-Z]{2,}\S*)/i
  );
  if (screenshotMatch?.[1]) {
    const mode = /\bmobile\b/i.test(lower)
      ? 'mobile'
      : /\btablet\b/i.test(lower)
        ? 'tablet'
        : 'desktop';
    return {
      modelId: 'tool-screenshot',
      reason: 'Detected website screenshot request',
      rewrittenPrompt: screenshotMatch[1],
      toolOption: mode,
    };
  }

  // 3. URL Shortener: e.g. "shorten https://example.com"
  const shortUrlMatch = trimmed.match(
    /(?:shorten|short\s*url(?:\s+for)?)\s+(https?:\/\/\S+|[a-zA-Z0-9-]+\.[a-zA-Z]{2,}\S*)/i
  );
  if (shortUrlMatch?.[1]) {
    return {
      modelId: 'tool-shorturl',
      reason: 'Detected URL shortening request',
      rewrittenPrompt: shortUrlMatch[1],
    };
  }

  // 4. Translation: e.g. "translate good morning to hindi"
  const translateMatch = trimmed.match(
    /^translate\s+["']?(.+?)["']?\s+(?:to|into|in)\s+([a-zA-Z]+)$/i
  );
  if (translateMatch?.[1] && translateMatch?.[2]) {
    const langCode = LANGUAGE_MAP[translateMatch[2].toLowerCase()];
    if (langCode) {
      return {
        modelId: 'tool-translate',
        reason: `Detected translation to ${translateMatch[2]}`,
        rewrittenPrompt: translateMatch[1].trim(),
        toolOption: langCode,
      };
    }
  }

  // 5. GitHub Profile Lookup: e.g. "github profile torvalds"
  const githubMatch = trimmed.match(
    /^(?:check\s+|lookup\s+|get\s+)?github\s+(?:profile|user|account)?\s*@?([a-zA-Z0-9-]+)$/i
  );
  if (githubMatch?.[1]) {
    return {
      modelId: 'tool-github',
      reason: 'Detected GitHub profile lookup',
      rewrittenPrompt: githubMatch[1],
    };
  }

  // 6. Temp Email & Inbox OTP
  const emailMatch = trimmed.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
  if (
    emailMatch?.[1] &&
    /\b(?:inbox|otp|check|mail|messages?)\b/i.test(lower)
  ) {
    return {
      modelId: 'tool-tempmail',
      reason: 'Detected temporary inbox / OTP check',
      rewrittenPrompt: emailMatch[1],
    };
  }
  if (
    /\b(?:temp|temporary|disposable)\s*(?:mail|e-?mail)\b/i.test(lower) ||
    /\b(?:otp\s*(?:mail|email))\b/i.test(lower)
  ) {
    return {
      modelId: 'tool-tempmail',
      reason: 'Detected disposable email & OTP watcher request',
      rewrittenPrompt: '',
    };
  }

  // 7. Indian Calendar 2026
  if (/\b(?:indian\s+)?calendar\s*(?:2026)?\b/i.test(lower)) {
    const matchedMonth = MONTH_LIST.find((m) => lower.includes(m));
    return {
      modelId: 'tool-calendar',
      reason: 'Detected 2026 calendar request',
      rewrittenPrompt: '',
      toolOption: matchedMonth || 'year',
    };
  }

  // 8. Latest News
  const newsMatch = trimmed.match(
    /^(?:latest|today'?s|top|search)?\s*news\s+(?:about|on|for)\s+(.+)$/i
  );
  if (newsMatch?.[1]) {
    return {
      modelId: 'tool-news',
      reason: 'Detected live news search',
      rewrittenPrompt: newsMatch[1].trim(),
    };
  }

  // 9. Wikipedia Search
  const wikiMatch = trimmed.match(/^(?:wiki|wikipedia)\s+(?:search\s+)?(.+)$/i);
  if (wikiMatch?.[1]) {
    return {
      modelId: 'tool-wiki',
      reason: 'Detected Wikipedia lookup',
      rewrittenPrompt: wikiMatch[1].trim(),
    };
  }

  // 10. Music Search (Deezer / SoundCloud)
  const musicMatch = trimmed.match(
    /^(?:search\s+)?(?:song|music|track|deezer)\s+(?:for\s+)?(.+)$/i
  );
  if (musicMatch?.[1]) {
    return {
      modelId: 'tool-deezer',
      reason: 'Detected music search with audio preview',
      rewrittenPrompt: musicMatch[1].trim(),
    };
  }

  // 10b. Live Weather
  const weatherMatch = trimmed.match(
    /^(?:weather|forecast|temperature)\s+(?:in|of|for|at)?\s*(.+)$/i
  );
  if (weatherMatch?.[1]) {
    return {
      modelId: 'tool-weather',
      reason: 'Detected live weather lookup',
      rewrittenPrompt: weatherMatch[1].trim(),
    };
  }

  // 10c. Dictionary Definition
  const dictMatch = trimmed.match(
    /^(?:define|meaning\s+of|dictionary)\s+([a-zA-Z-]+)$/i
  );
  if (dictMatch?.[1]) {
    return {
      modelId: 'tool-dictionary',
      reason: 'Detected dictionary & pronunciation lookup',
      rewrittenPrompt: dictMatch[1].trim(),
    };
  }

  // 10d. QR Code Generator
  const qrMatch = trimmed.match(
    /^(?:qr\s*code|generate\s+qr(?:\s+code)?|make\s+qr)\s+(?:for\s+)?(.+)$/i
  );
  if (qrMatch?.[1]) {
    return {
      modelId: 'tool-qrcode',
      reason: 'Detected QR code request',
      rewrittenPrompt: qrMatch[1].trim(),
    };
  }

  // 10e. Password / UUID / Hash Generator
  if (/^(?:generate|create|make)\s+(?:a\s+)?(?:strong\s+)?(?:password|uuid|api\s*key|secret)\b/i.test(lower)) {
    return {
      modelId: 'tool-passgen',
      reason: 'Detected security credential generator request',
      rewrittenPrompt: '',
    };
  }

  // 10f. Live Crypto Prices
  if (/\b(?:crypto|bitcoin|btc|ethereum|eth|solana)\s+(?:price|prices|rate)\b/i.test(lower)) {
    return {
      modelId: 'tool-crypto',
      reason: 'Detected live cryptocurrency price lookup',
      rewrittenPrompt: 'btc eth sol',
    };
  }

  // 10g. Hacker News Search
  const hnMatch = trimmed.match(/^(?:hacker\s*news|hn)\s+(?:about|for|on)?\s*(.*)$/i);
  if (hnMatch) {
    return {
      modelId: 'tool-hackernews',
      reason: 'Detected Hacker News tech search',
      rewrittenPrompt: hnMatch[1]?.trim() || 'AI',
    };
  }

  // 11. Image Generation Intent (Pollinations Flux Unlimited)
  const imagePrefixMatch = trimmed.match(
    /^(?:please\s+)?(?:generate|create|draw|make|paint|render|design)\s+(?:an?\s+)?(?:image|picture|photo|artwork|illustration|logo|wallpaper|poster)\s+(?:of\s+)?(.+)$/i
  );
  if (imagePrefixMatch?.[1]) {
    return {
      modelId: 'img-pollinations',
      reason: 'Detected image generation prompt (Unlimited Flux)',
      rewrittenPrompt: imagePrefixMatch[1].trim(),
    };
  }
  if (
    /^(?:image|img)\s*:\s*(.+)$/i.test(trimmed)
  ) {
    return {
      modelId: 'img-pollinations',
      reason: 'Detected image generation prompt (Unlimited Flux)',
      rewrittenPrompt: trimmed.replace(/^(?:image|img)\s*:\s*/i, '').trim(),
    };
  }

  // 12. Asyntai product / Hindi Devanagari queries -> Asyntai
  const hasDevanagari = /[\u0900-\u097F]/.test(trimmed);
  if (/\basyntai\b/i.test(lower) || hasDevanagari) {
    return {
      modelId: 'asyntai',
      reason: hasDevanagari
        ? 'Detected Hindi query (Asyntai native support)'
        : 'Detected Asyntai product question',
    };
  }

  // 13. Spiritual / Gita guidance
  if (
    /\b(?:bhagavad\s*gita|gita|krishna|arjuna|dharma|karma|spiritual\s+guidance)\b/i.test(
      lower
    )
  ) {
    return {
      modelId: 'gita',
      reason: 'Detected spiritual / Bhagavad Gita topic',
    };
  }

  // 14. Emotional support
  if (
    /\b(?:anxious|anxiety|depressed|lonely|overwhelmed|stressed\s+out|panic\s+attack|feel\s+sad)\b/i.test(
      lower
    )
  ) {
    return {
      modelId: 'feelbetter',
      reason: 'Detected emotional support context',
    };
  }

  // 15. Coding, debugging, math, SQL, architecture -> DeepSeek V3.2
  const hasCodeAttachment = attachments.some((a) =>
    /\.(ts|tsx|js|jsx|py|java|go|rs|cpp|c|sql|json|html|css|sh)$/i.test(a.name)
  );
  const codingKeywords =
    /\b(?:code|coding|bug|debug|fix\s+this|error|exception|stack\s*trace|typescript|javascript|python|react|node\.?js|express|sql|query|regex|algorithm|leetcode|docker|kubernetes|api|endpoint|function|class|async|await|css|tailwind|html|json)\b/i;

  if (hasCodeAttachment || codingKeywords.test(lower) || trimmed.includes('```')) {
    return {
      modelId: 'deepseekv3',
      reason: 'Selected DeepSeek V3.2 for coding & technical reasoning',
    };
  }

  // 16. Deep analysis / comparison / strategy -> Claude Sonnet 4.5 (Honcho)
  if (
    /\b(?:compare|pros\s+and\s+cons|architecture|strategy|analyze|essay|write\s+an?\s+email|brainstorm|explain|summarize)\b/i.test(
      lower
    ) ||
    trimmed.length > 140
  ) {
    return {
      modelId: 'honcho',
      reason: 'Selected Claude Sonnet 4.5 for writing & analysis',
    };
  }

  // 17. Short quick greetings / general queries -> Claude Sonnet 4.5 (fast & reliable)
  return {
    modelId: 'honcho',
    reason: 'Selected Claude Sonnet 4.5 for general assistance',
  };
}
