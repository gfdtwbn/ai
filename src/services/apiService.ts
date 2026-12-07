import {
  API_BASE_URL,
  API_ENDPOINT,
  API_HEADERS,
  HTTP_METHOD,
  REQUEST_BODY_CONFIGURATION,
  REQUEST_TIMEOUT_MS,
  STATUS_ENDPOINT,
} from '../config/api';
import { DEFAULT_MODEL_ID, getModelById } from '../config/models';
import type { ApiStatusResponse, AsyntaiApiResponse, TempMailData } from '../types/chat';

export type ApiErrorCode =
  | 'ABORTED'
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'INVALID_JSON'
  | 'EMPTY_REPLY'
  | 'API_ERROR';

export class ApiServiceError extends Error {
  readonly code: ApiErrorCode;
  readonly statusCode?: number;

  constructor(message: string, code: ApiErrorCode, statusCode?: number) {
    super(message);
    this.name = 'ApiServiceError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

function createLinkedSignal(externalSignal?: AbortSignal, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  let timedOut = false;

  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => {
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      window.clearTimeout(timeoutId);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    },
  };
}

export async function sendMessageToAsyntai(
  text: string,
  modelId: string = DEFAULT_MODEL_ID,
  externalSignal?: AbortSignal,
  imageRatio = '1:1',
  toolOption = ''
): Promise<AsyntaiApiResponse> {
  const trimmed = text.trim();
  const modelDef = getModelById(modelId);
  const allowEmpty =
    modelId === 'tool-tempmail' ||
    modelId === 'tool-calendar' ||
    modelId === 'tool-crypto' ||
    modelId === 'tool-passgen' ||
    modelId === 'tool-quote';

  if (!trimmed && !allowEmpty) {
    throw new ApiServiceError('Message cannot be empty.', 'API_ERROR');
  }

  const timeoutMs =
    modelDef.kind === 'image' ? Math.max(REQUEST_TIMEOUT_MS, 48_000) : REQUEST_TIMEOUT_MS;
  const { signal, didTimeout, cleanup } = createLinkedSignal(externalSignal, timeoutMs);

  try {
    const basePath = `${API_BASE_URL}${API_ENDPOINT}`;
    let requestUrl = basePath;
    const headers: Record<string, string> = { ...API_HEADERS };
    const fetchOptions: RequestInit = {
      method: HTTP_METHOD,
      headers,
      signal,
    };

    if (HTTP_METHOD === 'GET') {
      const params = new URLSearchParams();
      params.set(REQUEST_BODY_CONFIGURATION.queryParameterName, trimmed);
      params.set('model', modelId);
      if (modelDef.kind === 'image' && modelDef.supportsRatio) {
        params.set('ratio', imageRatio);
      }
      if (toolOption) {
        params.set('option', toolOption);
      }
      requestUrl = `${basePath}?${params.toString()}`;
    } else {
      headers['Content-Type'] = 'application/json';
      fetchOptions.body = JSON.stringify({
        [REQUEST_BODY_CONFIGURATION.queryParameterName]: trimmed,
        model: modelId,
        ...(modelDef.kind === 'image' && modelDef.supportsRatio ? { ratio: imageRatio } : {}),
        ...(toolOption ? { option: toolOption } : {}),
      });
    }

    const response = await fetch(requestUrl, fetchOptions);
    const rawBody = await response.text();

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      throw new ApiServiceError(
        'Received an invalid response format from the server.',
        'INVALID_JSON',
        response.status
      );
    }

    if (!response.ok || parsed.success !== true) {
      const serverError =
        typeof parsed.error === 'string' && parsed.error
          ? parsed.error
          : `Request failed with status ${response.status}.`;
      const code: ApiErrorCode =
        parsed.code === 'TIMEOUT'
          ? 'TIMEOUT'
          : parsed.code === 'INVALID_JSON'
            ? 'INVALID_JSON'
            : parsed.code === 'EMPTY_REPLY'
              ? 'EMPTY_REPLY'
              : 'API_ERROR';
      throw new ApiServiceError(serverError, code, response.status);
    }

    const dataObj = parsed.data as Record<string, unknown> | undefined;
    const reply = typeof dataObj?.reply === 'string' ? dataObj.reply : '';
    const images = Array.isArray(dataObj?.images)
      ? dataObj.images.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
      : undefined;
    const audio =
      typeof dataObj?.audio === 'string' && dataObj.audio.trim().length > 0
        ? dataObj.audio
        : undefined;
    const tempMail =
      dataObj?.tempMail && typeof dataObj.tempMail === 'object'
        ? (dataObj.tempMail as TempMailData)
        : undefined;

    if (!reply.trim() && (!images || images.length === 0) && !tempMail) {
      throw new ApiServiceError(
        'The AI model returned an empty response.',
        'EMPTY_REPLY',
        response.status
      );
    }

    return {
      statusCode: typeof parsed.statusCode === 'number' ? parsed.statusCode : 200,
      success: true,
      kind:
        parsed.kind === 'image'
          ? 'image'
          : parsed.kind === 'tool'
            ? 'tool'
            : 'chat',
      model: typeof parsed.model === 'string' ? parsed.model : modelId,
      upstreamModel:
        typeof parsed.upstreamModel === 'string' ? parsed.upstreamModel : undefined,
      ratio: typeof parsed.ratio === 'string' ? parsed.ratio : undefined,
      data: {
        message: typeof dataObj?.message === 'string' ? dataObj.message : trimmed,
        reply,
        images,
        audio,
        tempMail,
      },
      timestamp:
        typeof parsed.timestamp === 'string' ? parsed.timestamp : new Date().toISOString(),
    };
  } catch (err) {
    if (err instanceof ApiServiceError) {
      throw err;
    }
    if (err instanceof Error && err.name === 'AbortError') {
      if (didTimeout()) {
        throw new ApiServiceError('Request timed out. Please try again.', 'TIMEOUT');
      }
      throw new ApiServiceError('Generation stopped.', 'ABORTED');
    }
    throw new ApiServiceError(
      'Unable to reach the Heart AI server. Check your connection and try again.',
      'NETWORK_ERROR'
    );
  } finally {
    cleanup();
  }
}

export async function fetchApiStatus(
  probe = false,
  modelId: string = DEFAULT_MODEL_ID,
  externalSignal?: AbortSignal
): Promise<ApiStatusResponse> {
  const { signal, cleanup } = createLinkedSignal(externalSignal, 16_000);
  try {
    const params = new URLSearchParams();
    if (probe) params.set('probe', 'true');
    if (modelId) params.set('model', modelId);
    const query = params.toString();
    const response = await fetch(
      `${API_BASE_URL}${STATUS_ENDPOINT}${query ? `?${query}` : ''}`,
      {
        method: 'GET',
        headers: API_HEADERS,
        signal,
      }
    );
    const parsed = (await response.json()) as ApiStatusResponse;
    return parsed;
  } finally {
    cleanup();
  }
}

export async function fetchTempMailInbox(
  email: string,
  token?: string,
  externalSignal?: AbortSignal
): Promise<{
  success: boolean;
  email: string;
  total: number;
  detectedOtps: string[];
  messages: TempMailData['messages'];
  checkedAt?: string;
}> {
  const { signal, cleanup } = createLinkedSignal(externalSignal, 15_000);
  try {
    const params = new URLSearchParams({
      action: 'inbox',
      email,
    });
    if (token) {
      params.set('token', token);
    }
    const response = await fetch(`${API_BASE_URL}/tempmail?${params.toString()}`, {
      method: 'GET',
      headers: API_HEADERS,
      signal,
    });
    const parsed = (await response.json()) as {
      success: boolean;
      email: string;
      total: number;
      detectedOtps: string[];
      messages: TempMailData['messages'];
      checkedAt?: string;
      error?: string;
    };
    if (!response.ok || !parsed.success) {
      throw new ApiServiceError(
        parsed.error || 'Could not check temporary mailbox.',
        'API_ERROR',
        response.status
      );
    }
    return parsed;
  } finally {
    cleanup();
  }
}
