import { useMemo, useState } from 'react';
import { Check, Copy, Download, Eye } from 'lucide-react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark, oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useApp } from '../../context/AppContext';
import {
  downloadTextFile,
  isPreviewSupported,
  type ExtractedCodeFile,
} from '../../utils/codeArtifactExtractor';
import { ArtifactPreviewModal } from '../Message/ArtifactPreviewModal';

interface CodeBlockProps {
  language?: string;
  code: string;
}

const DEFAULT_EXT_MAP: Record<string, string> = {
  python: 'script.py',
  py: 'script.py',
  javascript: 'script.js',
  js: 'script.js',
  typescript: 'index.ts',
  ts: 'index.ts',
  tsx: 'App.tsx',
  jsx: 'App.jsx',
  html: 'index.html',
  css: 'styles.css',
  json: 'data.json',
  sql: 'query.sql',
  bash: 'script.sh',
  sh: 'script.sh',
  yaml: 'config.yml',
  yml: 'config.yml',
  markdown: 'notes.md',
  md: 'notes.md',
  java: 'Main.java',
  cpp: 'main.cpp',
  c: 'main.c',
  go: 'main.go',
  rust: 'main.rs',
  php: 'index.php',
  svg: 'graphic.svg',
};

export function CodeBlock({ language = 'text', code }: CodeBlockProps) {
  const { resolvedTheme } = useApp();
  const [copied, setCopied] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const langKey = (language || 'text').toLowerCase();
  const filename =
    DEFAULT_EXT_MAP[langKey] || `snippet.${langKey === 'text' ? 'txt' : langKey}`;

  const singleFileList: ExtractedCodeFile[] = useMemo(
    () => [
      {
        id: `inline-${filename}`,
        filename,
        language: langKey,
        content: code,
        lines: code.split('\n').length,
        bytes: new Blob([code]).size,
      },
    ],
    [code, filename, langKey]
  );

  const canPreview = isPreviewSupported(singleFileList);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const handleDownload = () => {
    downloadTextFile(filename, code);
  };

  const displayLanguage = language || 'code';

  return (
    <>
      <div className="my-3.5 rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="flex items-center justify-between px-3.5 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)]">
          <span className="text-[11px] font-mono font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            {displayLanguage}
          </span>
          <div className="flex items-center gap-1">
            {canPreview && (
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)] px-2 py-1 rounded-md transition-colors"
                title="Live Preview"
                aria-label="Open live code preview"
              >
                <Eye className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Preview</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-2 py-1 rounded-md hover:bg-[var(--bg-hover)] transition-colors"
              title="Download file"
              aria-label="Download code file"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Download</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-2 py-1 rounded-md hover:bg-[var(--bg-hover)] transition-colors"
              aria-label="Copy code"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto text-[13px]">
          <SyntaxHighlighter
            language={language}
            style={resolvedTheme === 'dark' ? oneDark : oneLight}
            customStyle={{
              margin: 0,
              padding: '0.95rem 1.05rem',
              background: 'transparent',
              fontSize: '0.86rem',
              lineHeight: 1.55,
              fontFamily:
                '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
            }}
            codeTagProps={{
              style: {
                background: 'transparent',
                fontFamily: 'inherit',
              },
            }}
            wrapLongLines={false}
          >
            {code}
          </SyntaxHighlighter>
        </div>
      </div>

      <ArtifactPreviewModal
        open={previewOpen}
        files={singleFileList}
        onClose={() => setPreviewOpen(false)}
      />
    </>
  );
}
