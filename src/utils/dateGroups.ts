import type { Conversation } from '../types/chat';

export type DateBucket = 'Today' | 'Previous 7 Days' | 'Previous 30 Days' | 'Older';

export interface ConversationGroup {
  label: DateBucket;
  items: Conversation[];
}

export function getDateBucket(isoDate: string, now = new Date()): DateBucket {
  const target = new Date(isoDate);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  const diffDays = Math.floor(
    (startOfToday.getTime() - startOfTarget.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays <= 0) return 'Today';
  if (diffDays <= 7) return 'Previous 7 Days';
  if (diffDays <= 30) return 'Previous 30 Days';
  return 'Older';
}

export function groupConversationsByDate(conversations: Conversation[]): ConversationGroup[] {
  const order: DateBucket[] = ['Today', 'Previous 7 Days', 'Previous 30 Days', 'Older'];
  const buckets: Record<DateBucket, Conversation[]> = {
    Today: [],
    'Previous 7 Days': [],
    'Previous 30 Days': [],
    Older: [],
  };

  const sorted = [...conversations].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  for (const conv of sorted) {
    const bucket = getDateBucket(conv.updatedAt);
    buckets[bucket].push(conv);
  }

  return order
    .filter((label) => buckets[label].length > 0)
    .map((label) => ({ label, items: buckets[label] }));
}

export function formatMessageTime(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(isoDate));
  } catch {
    return '';
  }
}

export function generateConversationTitle(prompt: string): string {
  const cleaned = prompt.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'New conversation';
  return cleaned.length > 44 ? `${cleaned.slice(0, 44).trim()}...` : cleaned;
}
