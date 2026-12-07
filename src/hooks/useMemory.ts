import { useCallback, useEffect, useState } from 'react';
import type { MemoryItem } from '../types/chat';
import { loadMemories, saveMemories } from '../utils/storage';

export function useMemory() {
  const [memories, setMemories] = useState<MemoryItem[]>(() => loadMemories());

  useEffect(() => {
    saveMemories(memories);
  }, [memories]);

  const addMemory = useCallback(
    (content: string, source: 'manual' | 'chat' = 'manual'): MemoryItem | null => {
      const cleaned = content.replace(/\s+/g, ' ').trim();
      if (!cleaned) return null;

      let created: MemoryItem | null = null;
      setMemories((prev) => {
        const duplicate = prev.some(
          (m) => m.content.toLowerCase() === cleaned.toLowerCase()
        );
        if (duplicate) return prev;
        created = {
          id: crypto.randomUUID(),
          content: cleaned,
          createdAt: new Date().toISOString(),
          source,
        };
        return [created, ...prev];
      });
      return created;
    },
    []
  );

  const updateMemory = useCallback((id: string, content: string) => {
    const cleaned = content.replace(/\s+/g, ' ').trim();
    if (!cleaned) return;
    setMemories((prev) =>
      prev.map((m) => (m.id === id ? { ...m, content: cleaned } : m))
    );
  }, []);

  const deleteMemory = useCallback((id: string) => {
    setMemories((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const clearAllMemories = useCallback(() => {
    setMemories([]);
  }, []);

  return {
    memories,
    addMemory,
    updateMemory,
    deleteMemory,
    clearAllMemories,
  };
}
