import { DEFAULT_MODEL_ID } from '../config/models';
import type { AppSettings, Conversation, MemoryItem } from '../types/chat';

const CONVERSATIONS_KEY = 'asyntai.conversations.v1';
const ACTIVE_CONVERSATION_KEY = 'asyntai.activeConversationId.v1';
const SETTINGS_KEY = 'asyntai.settings.v1';
const SIDEBAR_COLLAPSED_KEY = 'asyntai.sidebarCollapsed.v1';
const MEMORIES_KEY = 'asyntai.memories.v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  fontSize: 'medium',
  chatDensity: 'comfortable',
  enterToSend: true,
  userName: 'Akhil Kumar',
  workRole: '',
  customPreferences: '',
  preferencesEnabled: true,
  memoryEnabled: true,
  conversationContextEnabled: true,
  selectedModelId: DEFAULT_MODEL_ID,
  selectedImageRatio: '1:1',
};

export function loadConversations(): Conversation[] {
  try {
    const raw = window.localStorage.getItem(CONVERSATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Conversation[]) : [];
  } catch {
    return [];
  }
}

export function saveConversations(conversations: Conversation[]): void {
  try {
    window.localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadActiveConversationId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_CONVERSATION_KEY);
  } catch {
    return null;
  }
}

export function saveActiveConversationId(id: string | null): void {
  try {
    if (id) {
      window.localStorage.setItem(ACTIVE_CONVERSATION_KEY, id);
    } else {
      window.localStorage.removeItem(ACTIVE_CONVERSATION_KEY);
    }
  } catch {
    // Ignore
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function loadSidebarCollapsed(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveSidebarCollapsed(collapsed: boolean): void {
  try {
    window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed));
  } catch {
    // Ignore
  }
}

export function loadMemories(): MemoryItem[] {
  try {
    const raw = window.localStorage.getItem(MEMORIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MemoryItem[]) : [];
  } catch {
    return [];
  }
}

export function saveMemories(memories: MemoryItem[]): void {
  try {
    window.localStorage.setItem(MEMORIES_KEY, JSON.stringify(memories));
  } catch {
    // Ignore
  }
}
