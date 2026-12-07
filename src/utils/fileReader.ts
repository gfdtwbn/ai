import type { AttachmentFile } from '../types/chat';

const TEXT_EXTENSIONS = new Set([
  'txt',
  'md',
  'markdown',
  'json',
  'csv',
  'ts',
  'tsx',
  'js',
  'jsx',
  'py',
  'html',
  'css',
  'scss',
  'yaml',
  'yml',
  'xml',
  'sql',
  'sh',
  'env',
  'log',
]);

const MAX_TEXT_PREVIEW_CHARS = 8000;

export function isTextFile(file: File): boolean {
  if (file.type.startsWith('text/')) return true;
  if (file.type === 'application/json' || file.type === 'application/xml') return true;
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return TEXT_EXTENSIONS.has(ext);
}

export async function parseAttachment(file: File): Promise<AttachmentFile> {
  const readable = isTextFile(file) && file.size <= 512 * 1024;
  let textContent: string | undefined;

  if (readable) {
    try {
      const raw = await file.text();
      textContent =
        raw.length > MAX_TEXT_PREVIEW_CHARS
          ? `${raw.slice(0, MAX_TEXT_PREVIEW_CHARS)}\n... [truncated]`
          : raw;
    } catch {
      textContent = undefined;
    }
  }

  return {
    id: crypto.randomUUID(),
    name: file.name,
    size: file.size,
    type: file.type || 'application/octet-stream',
    isTextReadable: Boolean(textContent),
    textContent,
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function buildApiMessageWithAttachments(
  prompt: string,
  attachments: AttachmentFile[]
): string {
  if (attachments.length === 0) return prompt;

  const attachmentSections = attachments.map((att) => {
    if (att.textContent) {
      return `[Attached file: ${att.name}]\n\`\`\`\n${att.textContent}\n\`\`\``;
    }
    return `[Attached file: ${att.name} (${formatFileSize(att.size)})]`;
  });

  if (!prompt.trim()) {
    return attachmentSections.join('\n\n');
  }
  return `${prompt.trim()}\n\n${attachmentSections.join('\n\n')}`;
}
