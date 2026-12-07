export type MessageRole = 'user' | 'assistant';

export type FeedbackType = 'like' | 'dislike' | null;

export interface AttachmentFile {
  id: string;
  name: string;
  size: number;
  type: string;
  textContent?: string;
  isTextReadable: boolean;
}

export interface MemoryItem {
  id: string;
  content: string;
  createdAt: string;
  source: 'manual' | 'chat';
}

export interface TempMailMessage {
  id: string;
  from: string;
  subject: string;
  text: string;
  receivedAt: string;
  otps: string[];
  links: string[];
}

export interface TempMailData {
  email: string;
  token?: string;
  provider?: string;
  expiresAt?: string;
  durationMinutes?: number;
  messages: TempMailMessage[];
  detectedOtps: string[];
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  modelId?: string;
  upstreamModel?: string;
  routedFromAuto?: boolean;
  routeReason?: string;
  images?: string[];
  audio?: string;
  tempMail?: TempMailData;
  imageRatio?: string;
  attachments?: AttachmentFile[];
  feedback?: FeedbackType;
  isError?: boolean;
  errorMessage?: string;
  requestText?: string;
  memorySaved?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  modelId?: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type FontSizeOption = 'small' | 'medium' | 'large';
export type ChatDensityOption = 'compact' | 'comfortable' | 'spacious';

export interface AppSettings {
  theme: ThemeMode;
  fontSize: FontSizeOption;
  chatDensity: ChatDensityOption;
  enterToSend: boolean;
  userName: string;
  workRole: string;
  customPreferences: string;
  preferencesEnabled: boolean;
  memoryEnabled: boolean;
  conversationContextEnabled: boolean;
  selectedModelId: string;
  selectedImageRatio: string;
}

export interface ApiStatusResponse {
  success: boolean;
  connection: 'connected' | 'configured' | 'unconfigured' | 'error';
  httpStatus?: number;
  latencyMs?: number;
  message?: string;
  checkedAt: string;
  config: {
    configured: boolean;
    proxyActive: boolean;
    method: string;
    endpointPath: string;
    activeModel?: string;
    availableModels?: string[];
    hasAuthToken: boolean;
    supportsMultiTurnMemory: boolean;
    supportsStreaming: boolean;
    timeoutMs: number;
  };
}

export interface AsyntaiApiResponse {
  statusCode: number;
  success: boolean;
  kind?: 'chat' | 'image' | 'tool';
  model: string;
  upstreamModel?: string;
  ratio?: string;
  data: {
    message: string;
    reply: string;
    images?: string[];
    audio?: string;
    tempMail?: TempMailData;
  };
  timestamp: string;
}
