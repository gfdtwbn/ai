import type { AppSettings, ChatMessage, MemoryItem } from '../types/chat';

const MAX_CONTEXT_CHARS = 1200;

/**
 * Extracts explicit personal facts or preferences when a user asks the AI
 * to remember something (e.g. "Remember that I prefer TypeScript").
 */
export function extractMemoryCandidate(prompt: string): string | null {
  const cleaned = prompt.replace(/\s+/g, ' ').trim();
  if (!cleaned || cleaned.length > 260) return null;

  const explicitRemember = cleaned.match(
    /^(?:please\s+)?remember(?:\s+that)?\s+(.+)$/i
  );
  if (explicitRemember?.[1]) {
    const fact = explicitRemember[1].trim().replace(/[.!?]+$/, '');
    if (fact.length >= 4) return fact;
  }

  const factPatterns = [
    /^my name is\s+([^,.!?]{2,40})/i,
    /^call me\s+([^,.!?]{2,30})/i,
    /^i(?:'m| am) (?:a|an)\s+([^,.!?]{3,60})/i,
    /^i work (?:as|at|in)\s+([^,.!?]{3,70})/i,
    /^i live in\s+([^,.!?]{2,50})/i,
    /^i always prefer\s+([^.!?\n]{4,100})/i,
  ];

  for (const regex of factPatterns) {
    if (regex.test(cleaned)) {
      return cleaned.replace(/[.!?]+$/, '');
    }
  }

  return null;
}

interface BuildPromptInput {
  prompt: string;
  settings: AppSettings;
  memories: MemoryItem[];
  recentMessages: ChatMessage[];
}

/**
 * Prepends profile preferences, saved memories, and recent conversation turns
 * for chat models while keeping GET query size safely within limits.
 */
export function buildContextualChatPrompt({
  prompt,
  settings,
  memories,
  recentMessages,
}: BuildPromptInput): string {
  const contextParts: string[] = [];

  if (settings.preferencesEnabled) {
    const profileBits: string[] = [];
    if (settings.userName.trim()) {
      profileBits.push(`Name: ${settings.userName.trim()}`);
    }
    if (settings.workRole.trim()) {
      profileBits.push(`Role: ${settings.workRole.trim()}`);
    }
    if (settings.customPreferences.trim()) {
      profileBits.push(`Preferences: ${settings.customPreferences.trim()}`);
    }
    if (profileBits.length > 0) {
      contextParts.push(`[User Profile] ${profileBits.join(' | ')}`);
    }
  }

  if (settings.memoryEnabled && memories.length > 0) {
    const memoryLines = memories
      .slice(0, 8)
      .map((m) => `- ${m.content}`)
      .join('\n');
    contextParts.push(`[Saved Memories]\n${memoryLines}`);
  }

  if (settings.conversationContextEnabled && recentMessages.length > 0) {
    const validHistory = recentMessages
      .filter((m) => !m.isError && m.content.trim() && !m.images?.length)
      .slice(-4);

    if (validHistory.length > 0) {
      const turns = validHistory
        .map((m) => {
          const speaker = m.role === 'user' ? 'User' : 'Assistant';
          const snippet =
            m.content.length > 220 ? `${m.content.slice(0, 220)}...` : m.content;
          return `${speaker}: ${snippet}`;
        })
        .join('\n');
      contextParts.push(`[Recent Conversation]\n${turns}`);
    }
  }

  const wantsCodeFiles =
    /\b(?:create|build|make|write|generate|give)\b[\s\S]{0,40}\b(?:project|app|website|script|code|files?|html|css|python|javascript|typescript|\.py|\.js|\.ts|\.html)\b/i.test(
      prompt
    );
  if (wantsCodeFiles) {
    contextParts.push(
      '[Output Format] Put each file in a separate fenced code block with its filename in backticks right above it (e.g., `app.py`).'
    );
  }

  if (contextParts.length === 0) {
    return prompt;
  }

  let contextBlock = contextParts.join('\n\n');
  if (contextBlock.length > MAX_CONTEXT_CHARS) {
    contextBlock = `${contextBlock.slice(0, MAX_CONTEXT_CHARS)}...`;
  }

  return `${contextBlock}\n\n[Current User Message]\n${prompt}`;
}
