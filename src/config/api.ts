/**
 * Centralized API Configuration for Asyntai
 *
 * All sensitive upstream credentials and direct API URLs remain on the Node.js
 * proxy server (`server/index.mjs` via `.env`). The frontend routes requests
 * through the local `/api/chat` proxy so credentials are never exposed in
 * client bundles and CORS is handled cleanly.
 */

export const API_BASE_URL = '/api';

export const API_ENDPOINT = '/chat';

export const STATUS_ENDPOINT = '/status';

export const HTTP_METHOD = 'GET' as const;

export const API_HEADERS: Record<string, string> = {
  Accept: 'application/json',
};

// Credentials are managed server-side via process.env.ASYNTAI_API_AUTH_TOKEN
export const API_AUTH_TOKEN = '';

export const REQUEST_BODY_CONFIGURATION = {
  queryParameterName: 'text',
  encodeParameters: true,
  supportsConversationHistory: false,
  supportsStreaming: false,
} as const;

export const REQUEST_TIMEOUT_MS = 30_000;

export const API_CONFIG = {
  API_BASE_URL,
  API_ENDPOINT,
  STATUS_ENDPOINT,
  HTTP_METHOD,
  API_HEADERS,
  API_AUTH_TOKEN,
  REQUEST_BODY_CONFIGURATION,
  REQUEST_TIMEOUT_MS,
} as const;
