export type AIModelId =
  | 'auto'
  | 'asyntai'
  | 'honcho'
  | 'claudehaiku'
  | 'gpt5'
  | 'deepseekv3'
  | 'deepseekv2'
  | 'gemini'
  | 'kaylleno'
  | 'llama4'
  | 'unlimited'
  | 'feelbetter'
  | 'gita'
  | 'img-pollinations'
  | 'img-flux2'
  | 'img-flux2-klein'
  | 'img-realvis'
  | 'img-juggernaut'
  | 'img-disney'
  | 'tool-translate'
  | 'tool-currency'
  | 'tool-news'
  | 'tool-wiki'
  | 'tool-screenshot'
  | 'tool-shorturl'
  | 'tool-github'
  | 'tool-deezer'
  | 'tool-soundcloud'
  | 'tool-font'
  | 'tool-tempmail'
  | 'tool-hinglish'
  | 'tool-calendar'
  | 'tool-weather'
  | 'tool-dictionary'
  | 'tool-crypto'
  | 'tool-hackernews'
  | 'tool-qrcode'
  | 'tool-passgen'
  | 'tool-quote';

export type AIModelKind = 'auto' | 'chat' | 'image' | 'tool';

export type ImageRatioOption = '1:1' | '16:9' | '9:16' | '4:3' | '3:4' | '3:2' | '2:3';

export const IMAGE_RATIOS: ImageRatioOption[] = [
  '1:1',
  '16:9',
  '9:16',
  '4:3',
  '3:4',
  '3:2',
  '2:3',
];

export interface ToolOptionChoice {
  value: string;
  label: string;
}

export interface AIModelDefinition {
  id: AIModelId;
  name: string;
  shortName: string;
  provider: string;
  endpoint: string;
  description: string;
  kind: AIModelKind;
  supportsRatio?: boolean;
  badge?: string;
  placeholder?: string;
  toolOptions?: ToolOptionChoice[];
  defaultToolOption?: string;
}

export const AI_MODELS: AIModelDefinition[] = [
  {
    id: 'auto',
    name: 'Auto (Smart Router)',
    shortName: 'Auto',
    provider: 'Smart Select',
    endpoint: 'auto',
    description: 'Automatically picks the best AI or tool for your query',
    kind: 'auto',
    badge: 'Smart',
    placeholder: 'Ask anything — Auto picks the best AI model or tool for you...',
  },
  // Chat Models
  {
    id: 'asyntai',
    name: 'Asyntai',
    shortName: 'Asyntai',
    provider: 'Asyntai',
    endpoint: '/ai/asyntai',
    description: 'Default website & general assistant',
    kind: 'chat',
    badge: 'Default',
  },
  {
    id: 'honcho',
    name: 'Claude Sonnet 4.5',
    shortName: 'Sonnet 4.5',
    provider: 'Anthropic (Honcho)',
    endpoint: '/ai/honcho',
    description: 'Thoughtful reasoning & polished writing',
    kind: 'chat',
    badge: 'Claude',
  },
  {
    id: 'claudehaiku',
    name: 'Claude Haiku 5.5',
    shortName: 'Haiku 5.5',
    provider: 'Anthropic',
    endpoint: '/ai/claudehaiku',
    description: 'Fast, concise everyday responses',
    kind: 'chat',
    badge: 'Fast',
  },
  {
    id: 'gpt5',
    name: 'GPT-5',
    shortName: 'GPT-5',
    provider: 'OpenAI',
    endpoint: '/ai/gpt5',
    description: 'Broad knowledge & structured answers',
    kind: 'chat',
  },
  {
    id: 'deepseekv3',
    name: 'DeepSeek V3.2',
    shortName: 'DeepSeek V3',
    provider: 'DeepSeek',
    endpoint: '/ai/deepseekv3',
    description: 'Strong reasoning, coding & analysis',
    kind: 'chat',
  },
  {
    id: 'deepseekv2',
    name: 'DeepSeek V4 Flash',
    shortName: 'DeepSeek Flash',
    provider: 'DeepSeek',
    endpoint: '/ai/deepseekv2',
    description: 'Quick, lightweight problem solving',
    kind: 'chat',
    badge: 'Fast',
  },
  {
    id: 'gemini',
    name: 'Gemini',
    shortName: 'Gemini',
    provider: 'Google',
    endpoint: '/ai/gemini',
    description: 'Google Gemini conversational model',
    kind: 'chat',
  },
  {
    id: 'kaylleno',
    name: 'Gemini 3.1 Flash (Kaylleno)',
    shortName: 'Kaylleno',
    provider: 'Google',
    endpoint: '/ai/kaylleno',
    description: 'Fast Gemini 3.1 Flash responses',
    kind: 'chat',
  },
  {
    id: 'llama4',
    name: 'Llama 4 Scout 17B',
    shortName: 'Llama 4 Scout',
    provider: 'Meta',
    endpoint: '/ai/llama4',
    description: 'Fast open-weights Llama 4 model',
    kind: 'chat',
  },
  {
    id: 'unlimited',
    name: 'Unlimited Reasoning',
    shortName: 'Reasoning',
    provider: 'Unlimited AI',
    endpoint: '/ai/unlimited',
    description: 'Step-by-step reasoning capabilities',
    kind: 'chat',
    badge: 'Reasoning',
  },
  {
    id: 'feelbetter',
    name: 'FeelBetter AI',
    shortName: 'FeelBetter',
    provider: 'FeelBetterBot',
    endpoint: '/ai/feelbetter',
    description: 'Empathetic support for stress & reflection',
    kind: 'chat',
  },
  {
    id: 'gita',
    name: 'Gita AI',
    shortName: 'Gita AI',
    provider: 'Gita',
    endpoint: '/ai/gita',
    description: 'Bhagavad Gita wisdom & life guidance',
    kind: 'chat',
  },

  // Image Generation Models
  {
    id: 'img-pollinations',
    name: 'Pollinations Flux (Unlimited)',
    shortName: 'Flux Unlimited',
    provider: 'Pollinations AI',
    endpoint: 'https://image.pollinations.ai',
    description: '100% free unlimited image generation with custom ratios',
    kind: 'image',
    supportsRatio: true,
    badge: 'Unlimited',
  },
  {
    id: 'img-flux2',
    name: 'Flux 2 Klein 4B',
    shortName: 'Flux 2 Klein',
    provider: 'Black Forest Labs',
    endpoint: '/image/flux2',
    description: 'Fast watermark-free AI image generation',
    kind: 'image',
    supportsRatio: false,
    badge: 'Image',
  },
  {
    id: 'img-flux2-klein',
    name: 'Flux 2 Klein (Ratio)',
    shortName: 'Flux 2 Ratio',
    provider: 'AIArt',
    endpoint: '/image/aiart',
    description: 'Flux 2 Klein with custom aspect ratios',
    kind: 'image',
    supportsRatio: true,
    badge: 'Image',
  },
  {
    id: 'img-realvis',
    name: 'Realistic 5 (RealVis)',
    shortName: 'Realistic 5',
    provider: 'AIArt',
    endpoint: '/image/aiart',
    description: 'Photorealistic portraits, scenes & lighting',
    kind: 'image',
    supportsRatio: true,
    badge: 'Image',
  },
  {
    id: 'img-juggernaut',
    name: 'Juggernaut Realistic',
    shortName: 'Juggernaut',
    provider: 'AIArt',
    endpoint: '/image/aiart',
    description: 'High-detail cinematic realistic artwork',
    kind: 'image',
    supportsRatio: true,
    badge: 'Image',
  },
  {
    id: 'img-disney',
    name: 'Disney Cartoon SDXL',
    shortName: 'Disney Cartoon',
    provider: 'AIArt',
    endpoint: '/image/aiart',
    description: 'Stylized 3D cartoon & storybook art',
    kind: 'image',
    supportsRatio: true,
    badge: 'Image',
  },

  // Utility, Search & Media Tools
  {
    id: 'tool-translate',
    name: 'Translate + Voice TTS',
    shortName: 'Translate',
    provider: 'Google Translate',
    endpoint: '/tools/googletranslate',
    description: 'Translate text + generate spoken MP3 audio',
    kind: 'tool',
    badge: 'Tool',
    placeholder: 'Enter text to translate (auto-detects source language)...',
    defaultToolOption: 'hi',
    toolOptions: [
      { value: 'hi', label: 'Hindi' },
      { value: 'en', label: 'English' },
      { value: 'es', label: 'Spanish' },
      { value: 'fr', label: 'French' },
      { value: 'de', label: 'German' },
      { value: 'ja', label: 'Japanese' },
      { value: 'ko', label: 'Korean' },
      { value: 'ar', label: 'Arabic' },
      { value: 'ru', label: 'Russian' },
      { value: 'pt', label: 'Portuguese' },
      { value: 'id', label: 'Indonesian' },
    ],
  },
  {
    id: 'tool-currency',
    name: 'Currency & Crypto Converter',
    shortName: 'Currency',
    provider: 'Live Rates',
    endpoint: '/tools/currencyconverter',
    description: 'Convert fiat & crypto (e.g. "100 USD to INR")',
    kind: 'tool',
    badge: 'Tool',
    placeholder: 'Type conversion, e.g. "100 USD to INR" or "1 BTC to USD"...',
  },
  {
    id: 'tool-news',
    name: 'Google News Search',
    shortName: 'News',
    provider: 'Google News',
    endpoint: '/search/googlenews',
    description: 'Live top news headlines & article links',
    kind: 'tool',
    badge: 'Search',
    placeholder: 'Enter news topic (e.g. AI, startups, cricket)...',
  },
  {
    id: 'tool-wiki',
    name: 'Wikipedia Search',
    shortName: 'Wikipedia',
    provider: 'Wikipedia',
    endpoint: '/search/wikipedia',
    description: 'Multi-language Wikipedia article search',
    kind: 'tool',
    badge: 'Search',
    placeholder: 'Search Wikipedia articles...',
  },
  {
    id: 'tool-screenshot',
    name: 'Website Screenshot',
    shortName: 'Screenshot',
    provider: 'Web Capture',
    endpoint: '/tools/screenshot',
    description: 'Capture desktop, tablet, or mobile webpage preview',
    kind: 'tool',
    badge: 'Tool',
    placeholder: 'Enter website URL (e.g. https://github.com)...',
    defaultToolOption: 'desktop',
    toolOptions: [
      { value: 'desktop', label: 'Desktop' },
      { value: 'tablet', label: 'Tablet' },
      { value: 'mobile', label: 'Mobile' },
    ],
  },
  {
    id: 'tool-shorturl',
    name: 'URL Shortener',
    shortName: 'Short URL',
    provider: 'TinyURL',
    endpoint: '/tools/shorturl',
    description: 'Create short, shareable links instantly',
    kind: 'tool',
    badge: 'Tool',
    placeholder: 'Paste a long URL to shorten...',
  },
  {
    id: 'tool-github',
    name: 'GitHub Profile Lookup',
    shortName: 'GitHub',
    provider: 'GitHub',
    endpoint: '/stalk/github',
    description: 'Fetch repos, followers, bio & profile stats',
    kind: 'tool',
    badge: 'Lookup',
    placeholder: 'Enter GitHub username (e.g. torvalds)...',
  },
  {
    id: 'tool-deezer',
    name: 'Deezer Music + Preview',
    shortName: 'Deezer',
    provider: 'Deezer',
    endpoint: '/search/deezer',
    description: 'Search songs with playable 30s MP3 audio preview',
    kind: 'tool',
    badge: 'Music',
    placeholder: 'Search song or artist on Deezer...',
  },
  {
    id: 'tool-soundcloud',
    name: 'SoundCloud Search',
    shortName: 'SoundCloud',
    provider: 'SoundCloud',
    endpoint: '/music/soundcloud',
    description: 'Find SoundCloud tracks, artists & links',
    kind: 'tool',
    badge: 'Music',
    placeholder: 'Search tracks on SoundCloud...',
  },
  {
    id: 'tool-font',
    name: 'DaFont Font Finder',
    shortName: 'Fonts',
    provider: 'DaFont',
    endpoint: '/search/font',
    description: 'Search fonts with download links & license info',
    kind: 'tool',
    badge: 'Search',
    placeholder: 'Search font name (e.g. roboto, serif)...',
  },
  {
    id: 'tool-tempmail',
    name: 'Temp Mail & Inbox (Mail.tm)',
    shortName: 'Temp Mail',
    provider: 'Mail.tm',
    endpoint: 'https://api.mail.tm',
    description: 'Disposable Mail.tm email with live auto-OTP detection',
    kind: 'tool',
    badge: 'Tool',
    placeholder: 'Press Enter to create a Mail.tm address, or paste one to check inbox...',
  },
  {
    id: 'tool-hinglish',
    name: 'Indian Slang (Hinglish)',
    shortName: 'Hinglish',
    provider: 'Fun',
    endpoint: '/fun/text',
    description: 'Convert English text into playful Hinglish slang',
    kind: 'tool',
    badge: 'Fun',
    placeholder: 'Type a sentence to convert into Hinglish slang...',
  },
  {
    id: 'tool-calendar',
    name: 'Indian Calendar 2026',
    shortName: 'Calendar 2026',
    provider: 'Canvas',
    endpoint: '/canvas/calendar',
    description: 'Render 2026 Indian holiday calendar image',
    kind: 'tool',
    badge: 'Canvas',
    placeholder: 'Type "2026" or press Enter for the selected month/year...',
    defaultToolOption: 'year',
    toolOptions: [
      { value: 'year', label: 'Full Year' },
      { value: 'january', label: 'January' },
      { value: 'february', label: 'February' },
      { value: 'march', label: 'March' },
      { value: 'april', label: 'April' },
      { value: 'may', label: 'May' },
      { value: 'june', label: 'June' },
      { value: 'july', label: 'July' },
      { value: 'august', label: 'August' },
      { value: 'september', label: 'September' },
      { value: 'october', label: 'October' },
      { value: 'november', label: 'November' },
      { value: 'december', label: 'December' },
    ],
  },
  {
    id: 'tool-weather',
    name: 'Live Weather & Forecast',
    shortName: 'Weather',
    provider: 'Open-Meteo',
    endpoint: 'https://api.open-meteo.com',
    description: 'Unlimited real-time weather & 5-day forecast for any city',
    kind: 'tool',
    badge: 'Unlimited',
    placeholder: 'Enter city name (e.g. Mumbai, London, Tokyo)...',
  },
  {
    id: 'tool-dictionary',
    name: 'Dictionary & Audio',
    shortName: 'Dictionary',
    provider: 'Free Dictionary',
    endpoint: 'https://api.dictionaryapi.dev',
    description: 'Definitions, examples, synonyms & spoken MP3 pronunciation',
    kind: 'tool',
    badge: 'Unlimited',
    placeholder: 'Enter an English word (e.g. serendipity)...',
  },
  {
    id: 'tool-crypto',
    name: 'Live Crypto Prices',
    shortName: 'Crypto',
    provider: 'CoinGecko',
    endpoint: 'https://api.coingecko.com',
    description: 'Live USD/INR prices & 24h change (leave blank for top coins)',
    kind: 'tool',
    badge: 'Unlimited',
    placeholder: 'Enter coins like "btc eth sol" or press Enter for top coins...',
  },
  {
    id: 'tool-hackernews',
    name: 'Hacker News Search',
    shortName: 'Hacker News',
    provider: 'Algolia HN',
    endpoint: 'https://hn.algolia.com',
    description: 'Search unlimited tech stories & discussions on Hacker News',
    kind: 'tool',
    badge: 'Unlimited',
    placeholder: 'Search tech topic (e.g. React, Rust, AI)...',
  },
  {
    id: 'tool-qrcode',
    name: 'QR Code Generator',
    shortName: 'QR Code',
    provider: 'Built-in Local',
    endpoint: 'local://qrcode',
    description: 'Instant, offline-safe PNG QR codes for any link or text',
    kind: 'tool',
    badge: 'Unlimited',
    placeholder: 'Enter URL or text to convert into a QR code...',
  },
  {
    id: 'tool-passgen',
    name: 'Password, UUID & Hash',
    shortName: 'Security Gen',
    provider: 'Built-in Crypto',
    endpoint: 'local://passgen',
    description: 'Generate strong passwords, UUID v4, API secrets & SHA-256',
    kind: 'tool',
    badge: 'Unlimited',
    placeholder: 'Optional text to SHA-256 hash, or press Enter to generate...',
    defaultToolOption: '16',
    toolOptions: [
      { value: '12', label: '12 chars' },
      { value: '16', label: '16 chars' },
      { value: '24', label: '24 chars' },
      { value: '32', label: '32 chars' },
    ],
  },
  {
    id: 'tool-quote',
    name: 'Quote & Inspiration',
    shortName: 'Quote',
    provider: 'Quotes API',
    endpoint: 'https://dummyjson.com',
    description: 'Get an inspiring quote instantly with one tap',
    kind: 'tool',
    badge: 'Unlimited',
    placeholder: 'Press Enter for a fresh quote...',
  },
];

export const DEFAULT_MODEL_ID: AIModelId = 'asyntai';

export function getModelById(id?: string): AIModelDefinition {
  return AI_MODELS.find((m) => m.id === id) ?? AI_MODELS.find((m) => m.id === 'asyntai') ?? AI_MODELS[0];
}
