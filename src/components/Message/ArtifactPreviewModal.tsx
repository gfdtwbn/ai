import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  FileArchive,
  Monitor,
  RotateCw,
  Smartphone,
  X,
} from 'lucide-react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark, oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useApp } from '../../context/AppContext';
import {
  buildLivePreviewHtml,
  downloadFilesAsZip,
  downloadTextFile,
  formatBytes,
  isPreviewSupported,
  type ExtractedCodeFile,
} from '../../utils/codeArtifactExtractor';
import { MarkdownRenderer } from './MarkdownRenderer';

interface ArtifactPreviewModalProps {
  open: boolean;
  files: ExtractedCodeFile[];
  initialFileId?: string;
  onClose: () => void;
}

export function ArtifactPreviewModal({
  open,
  files,
  initialFileId,
  onClose,
}: ArtifactPreviewModalProps) {
  const { resolvedTheme } = useApp();
  const canPreviewHtml = useMemo(() => isPreviewSupported(files), [files]);

  const [activeFileId, setActiveFileId] = useState<string>(
    initialFileId || files[0]?.id || ''
  );
  const [viewMode, setViewMode] = useState<'preview' | 'code'>(
    canPreviewHtml ? 'preview' : 'code'
  );
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [reloadKey, setReloadKey] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setActiveFileId(initialFileId || files[0]?.id || '');
      setViewMode(canPreviewHtml ? 'preview' : 'code');
      setReloadKey((k) => k + 1);
    }
  }, [open, initialFileId, files, canPreviewHtml]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const activeFile = files.find((f) => f.id === activeFileId) ?? files[0];
  const isMarkdownFile =
    activeFile && ['md', 'markdown'].includes(activeFile.language.toLowerCase());

  const previewHtml = useMemo(() => {
    if (!open) return null;
    return buildLivePreviewHtml(files, resolvedTheme === 'dark');
  }, [files, open, resolvedTheme]);

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <AnimatePresence>
      {open && activeFile && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-5">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-5xl h-[88vh] flex flex-col rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Code & Live Preview"
          >
            {/* Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60">
              {/* Left: View Toggle + Filename */}
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="inline-flex items-center p-0.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)]">
                  {(previewHtml || isMarkdownFile) && (
                    <button
                      type="button"
                      onClick={() => setViewMode('preview')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                        viewMode === 'preview'
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>Preview</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setViewMode('code')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                      viewMode === 'code'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>Code</span>
                  </button>
                </div>

                <div className="hidden sm:block min-w-0">
                  <span className="text-xs font-mono font-medium text-[var(--text-primary)] truncate">
                    {activeFile.filename}
                  </span>
                  <span className="ml-2 text-[11px] text-[var(--text-tertiary)]">
                    {activeFile.lines} lines · {formatBytes(activeFile.bytes)}
                  </span>
                </div>
              </div>

              {/* Right: Viewport + Actions */}
              <div className="flex items-center gap-1.5">
                {viewMode === 'preview' && previewHtml && (
                  <>
                    <div className="hidden sm:inline-flex items-center p-0.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] mr-1">
                      <button
                        type="button"
                        onClick={() => setViewport('desktop')}
                        className={`p-1.5 rounded-lg transition-colors ${
                          viewport === 'desktop'
                            ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                            : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                        }`}
                        title="Desktop view"
                        aria-label="Desktop view"
                      >
                        <Monitor className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewport('mobile')}
                        className={`p-1.5 rounded-lg transition-colors ${
                          viewport === 'mobile'
                            ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                            : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]'
                        }`}
                        title="Mobile view"
                        aria-label="Mobile view"
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setReloadKey((k) => k + 1)}
                      className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                      title="Reload preview"
                      aria-label="Reload preview"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span className="hidden sm:inline">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Copy</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => downloadTextFile(activeFile.filename, activeFile.content)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
                  title={`Download ${activeFile.filename}`}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Download</span>
                </button>

                {files.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => void downloadFilesAsZip(files, 'heartai-project.zip')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent)] text-[#FAF9F6] hover:bg-[var(--accent-hover)] transition-colors"
                    title="Download all files as ZIP"
                  >
                    <FileArchive className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">ZIP</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors ml-1"
                  aria-label="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* File Switcher Tabs (when multi-file) */}
            {files.length >= 2 && (
              <div className="flex items-center gap-1 px-4 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 overflow-x-auto">
                {files.map((file) => {
                  const isActive = file.id === activeFile.id;
                  return (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => {
                        setActiveFileId(file.id);
                        if (
                          !['html', 'htm', 'svg', 'css', 'js', 'javascript', 'md', 'markdown'].includes(
                            file.language.toLowerCase()
                          )
                        ) {
                          setViewMode('code');
                        }
                      }}
                      className={`px-2.5 py-1 rounded-lg font-mono text-xs whitespace-nowrap transition-colors ${
                        isActive
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-sm'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/60'
                      }`}
                    >
                      {file.filename}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Main Content Body */}
            <div className="flex-1 overflow-hidden bg-[var(--bg-primary)] flex items-center justify-center">
              {viewMode === 'preview' && isMarkdownFile ? (
                <div className="w-full h-full overflow-y-auto p-6 sm:p-8">
                  <div className="max-w-3xl mx-auto">
                    <MarkdownRenderer content={activeFile.content} />
                  </div>
                </div>
              ) : viewMode === 'preview' && previewHtml ? (
                <div
                  className={`h-full transition-all duration-200 flex items-center justify-center ${
                    viewport === 'mobile' ? 'w-full p-4 bg-[var(--bg-elevated)]/60' : 'w-full'
                  }`}
                >
                  <iframe
                    key={`${reloadKey}-${viewport}`}
                    title="Heart AI Live Code Preview"
                    sandbox="allow-scripts"
                    srcDoc={previewHtml}
                    className={`bg-white transition-all duration-200 ${
                      viewport === 'mobile'
                        ? 'w-[390px] max-w-full h-full rounded-2xl border border-[var(--border-strong)] shadow-xl'
                        : 'w-full h-full border-0'
                    }`}
                  />
                </div>
              ) : (
                <div className="w-full h-full overflow-auto text-sm">
                  <SyntaxHighlighter
                    language={activeFile.language || 'text'}
                    style={resolvedTheme === 'dark' ? oneDark : oneLight}
                    showLineNumbers
                    customStyle={{
                      margin: 0,
                      padding: '1.25rem',
                      background: 'transparent',
                      minHeight: '100%',
                      fontSize: '0.86rem',
                      lineHeight: 1.6,
                      fontFamily:
                        '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
                    }}
                    codeTagProps={{
                      style: {
                        background: 'transparent',
                        fontFamily: 'inherit',
                      },
                    }}
                  >
                    {activeFile.content}
                  </SyntaxHighlighter>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
