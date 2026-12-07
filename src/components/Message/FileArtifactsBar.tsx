import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Download, Eye, FileArchive, FileCode2, FileText } from 'lucide-react';
import {
  downloadFilesAsZip,
  downloadTextFile,
  formatBytes,
  isPreviewSupported,
  type ExtractedArtifacts,
} from '../../utils/codeArtifactExtractor';

interface FileArtifactsBarProps {
  artifacts: ExtractedArtifacts;
  markdownContent: string;
  onOpenPreview: (fileId?: string) => void;
}

export function FileArtifactsBar({
  artifacts,
  markdownContent,
  onOpenPreview,
}: FileArtifactsBarProps) {
  const [downloadedId, setDownloadedId] = useState<string | null>(null);
  const [zipping, setZipping] = useState(false);

  const {
    files,
    hasMultipleFiles,
    hasLargeSingleFile,
    hasLargeDocument,
    suggestedDocFilename,
  } = artifacts;

  const canLivePreview = isPreviewSupported(files);

  if (!hasMultipleFiles && !hasLargeSingleFile && !hasLargeDocument) {
    return null;
  }

  const markDownloaded = (id: string) => {
    setDownloadedId(id);
    window.setTimeout(() => setDownloadedId(null), 1800);
  };

  const handleDownloadZip = async () => {
    if (zipping || files.length === 0) return;
    setZipping(true);
    try {
      await downloadFilesAsZip(files, 'heartai-project.zip');
      markDownloaded('zip');
    } finally {
      setZipping(false);
    }
  };

  if (hasMultipleFiles) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="mt-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.02)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
              <FileArchive className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--text-primary)]">
                {files.length} Project Files Ready
              </p>
              <p className="text-[11px] text-[var(--text-tertiary)]">
                Preview code or download files individually / as ZIP
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenPreview(files[0]?.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
            >
              <Eye className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{canLivePreview ? 'Live Preview' : 'Inspect Files'}</span>
            </button>

            <button
              type="button"
              disabled={zipping}
              onClick={() => void handleDownloadZip()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--accent)] text-[#FAF9F6] hover:bg-[var(--accent-hover)] transition-colors shadow-sm disabled:opacity-50"
            >
              {downloadedId === 'zip' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Downloaded ZIP</span>
                </>
              ) : (
                <>
                  <FileArchive className="w-3.5 h-3.5" />
                  <span>{zipping ? 'Creating ZIP...' : 'Download All (.zip)'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-2">
          {files.map((file) => (
            <button
              key={file.id}
              type="button"
              onClick={() => {
                downloadTextFile(file.filename, file.content);
                markDownloaded(file.id);
              }}
              className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] text-xs text-[var(--text-primary)] transition-colors"
              title={`Download ${file.filename} (${file.lines} lines, ${formatBytes(file.bytes)})`}
            >
              <FileCode2 className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
              <span className="font-mono text-[11px]">{file.filename}</span>
              <span className="text-[10px] text-[var(--text-tertiary)]">
                {formatBytes(file.bytes)}
              </span>
              {downloadedId === file.id ? (
                <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Download className="w-3 h-3 text-[var(--text-tertiary)]" />
              )}
            </button>
          ))}
        </div>
      </motion.div>
    );
  }

  if (hasLargeSingleFile && files[0]) {
    const file = files[0];
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.02)]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] shrink-0">
            <FileCode2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-mono font-medium text-[var(--text-primary)] truncate">
              {file.filename}
            </p>
            <p className="text-[11px] text-[var(--text-tertiary)]">
              {file.lines} lines · {formatBytes(file.bytes)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onOpenPreview(file.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
          >
            <Eye className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>{canLivePreview ? 'Preview' : 'View Code'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              downloadTextFile(file.filename, file.content);
              markDownloaded(file.id);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--accent)] text-[#FAF9F6] hover:bg-[var(--accent-hover)] transition-colors"
          >
            {downloadedId === file.id ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Downloaded</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </>
            )}
          </button>
        </div>
      </motion.div>
    );
  }

  // Large prose / document response
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5"
    >
      <div className="flex items-center gap-2.5">
        <div className="p-1.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
          <FileText className="w-4 h-4" />
        </div>
        <div>
          <p className="text-xs font-medium text-[var(--text-primary)]">
            Long Response Document
          </p>
          <p className="text-[11px] text-[var(--text-tertiary)]">
            {markdownContent.length.toLocaleString()} characters · Save locally
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            downloadTextFile(suggestedDocFilename.replace(/\.txt$/, '.md'), markdownContent);
            markDownloaded('doc-md');
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-colors"
        >
          {downloadedId === 'doc-md' ? (
            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Download className="w-3.5 h-3.5 text-[var(--accent)]" />
          )}
          <span>.md</span>
        </button>
        <button
          type="button"
          onClick={() => {
            downloadTextFile(suggestedDocFilename.replace(/\.md$/, '.txt'), markdownContent);
            markDownloaded('doc-txt');
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-colors"
        >
          {downloadedId === 'doc-txt' ? (
            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Download className="w-3.5 h-3.5 text-[var(--accent)]" />
          )}
          <span>.txt</span>
        </button>
      </div>
    </motion.div>
  );
}
