import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  Inbox,
  KeyRound,
  Mail,
  Pause,
  Play,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { fetchTempMailInbox } from '../../services/apiService';
import type { TempMailData } from '../../types/chat';

interface TempMailCardProps {
  conversationId: string;
  messageId: string;
  data: TempMailData;
}

export function TempMailCard({
  conversationId,
  messageId,
  data,
}: TempMailCardProps) {
  const { updateMessageTempMail } = useApp();

  const effectiveExpiresAtMs = useMemo(() => {
    const durationMs = (data.durationMinutes || 60) * 60 * 1000;
    if (!data.expiresAt) return Date.now() + durationMs;
    const parsed = new Date(data.expiresAt).getTime();
    if (!Number.isFinite(parsed) || Date.now() - parsed > 30 * 60 * 1000) {
      return Date.now() + durationMs;
    }
    return parsed;
  }, [data.durationMinutes, data.expiresAt]);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const isLegacyAddress = !data.token && data.provider !== 'mail.tm';
  const isExpired = isLegacyAddress || nowMs >= effectiveExpiresAtMs;

  const [autoWatch, setAutoWatch] = useState(!isExpired);
  const [checking, setChecking] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);

  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const remainingLabel = useMemo(() => {
    const diffSec = Math.max(0, Math.floor((effectiveExpiresAtMs - nowMs) / 1000));
    const mins = Math.floor(diffSec / 60);
    const secs = diffSec % 60;
    return `${mins}m ${String(secs).padStart(2, '0')}s left`;
  }, [effectiveExpiresAtMs, nowMs]);

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const checkInbox = useCallback(
    async (signal?: AbortSignal) => {
      if (!dataRef.current.email) return;
      setChecking(true);
      setCheckError(null);
      try {
        const res = await fetchTempMailInbox(
          dataRef.current.email,
          dataRef.current.token,
          signal
        );
        setLastCheckedAt(res.checkedAt || new Date().toISOString());
        updateMessageTempMail(conversationId, messageId, {
          ...dataRef.current,
          messages: res.messages,
          detectedOtps: res.detectedOtps,
        });
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        setCheckError(
          err instanceof Error ? err.message : 'Unable to check inbox right now.'
        );
      } finally {
        setChecking(false);
      }
    },
    [conversationId, messageId, updateMessageTempMail]
  );

  useEffect(() => {
    if (!autoWatch || isExpired || !data.email) return;

    const controller = new AbortController();
    const initialTimer = window.setTimeout(() => {
      void checkInbox(controller.signal);
    }, 1200);

    const intervalId = window.setInterval(() => {
      if (Date.now() >= effectiveExpiresAtMs) {
        setAutoWatch(false);
        return;
      }
      void checkInbox(controller.signal);
    }, 5000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      controller.abort();
    };
  }, [autoWatch, checkInbox, data.email, effectiveExpiresAtMs, isExpired]);

  const formatShortTime = (iso?: string) => {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat(undefined, {
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="mt-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden shadow-[0_1px_4px_rgba(0,0,0,0.03)]"
    >
      {/* Top Email Header */}
      <div className="p-3.5 bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] shrink-0">
            <Mail className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <code className="text-xs sm:text-sm font-mono font-medium text-[var(--text-primary)] break-all">
                {data.email}
              </code>
              <button
                type="button"
                onClick={() => void copyText('email', data.email)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-colors"
              >
                {copiedKey === 'email' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy Email</span>
                  </>
                )}
              </button>
            </div>
            <div className="flex items-center gap-2.5 mt-1 text-[11px] text-[var(--text-tertiary)] flex-wrap">
              {isLegacyAddress ? (
                <span className="text-amber-600 dark:text-amber-400">
                  Legacy address — generate a new Mail.tm email
                </span>
              ) : isExpired ? (
                <span className="text-red-500">Address expired</span>
              ) : autoWatch ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Auto-detecting messages &amp; OTPs · {remainingLabel}</span>
                </span>
              ) : (
                <span>Auto-watch paused · {remainingLabel}</span>
              )}
              {lastCheckedAt && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatShortTime(lastCheckedAt)}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isExpired && (
            <button
              type="button"
              onClick={() => setAutoWatch((prev) => !prev)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              title={autoWatch ? 'Pause auto-check' : 'Resume auto-check'}
            >
              {autoWatch ? (
                <>
                  <Pause className="w-3 h-3" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3 h-3" />
                  <span>Watch</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            disabled={checking}
            onClick={() => void checkInbox()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] disabled:opacity-50 transition-colors"
            title="Check inbox now"
          >
            <RefreshCw className={`w-3 h-3 ${checking ? 'animate-spin' : ''}`} />
            <span>Check</span>
          </button>
        </div>
      </div>

      {/* Auto-Detected OTP Banner */}
      <AnimatePresence>
        {data.detectedOtps.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="px-4 py-3 bg-emerald-500/10 border-b border-emerald-500/20 flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
              <KeyRound className="w-4 h-4 shrink-0" />
              <span className="text-xs font-medium">Auto-Detected OTP</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {data.detectedOtps.map((otp) => (
                <button
                  key={otp}
                  type="button"
                  onClick={() => void copyText(`otp-${otp}`, otp)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-emerald-500/35 hover:border-emerald-500 text-sm font-mono font-semibold tracking-wider text-[var(--text-primary)] shadow-sm transition-colors"
                  title="Click to copy OTP"
                >
                  <span>{otp}</span>
                  {copiedKey === `otp-${otp}` ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[var(--text-tertiary)]" />
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Inbox Body */}
      <div className="p-3.5">
        {checkError && (
          <p className="text-xs text-red-600 dark:text-red-400 mb-2">{checkError}</p>
        )}

        {data.messages.length === 0 ? (
          <div className="py-5 text-center text-xs text-[var(--text-tertiary)] flex flex-col items-center gap-1.5">
            <Inbox className="w-5 h-5 opacity-60" />
            <span>
              No messages yet. Send an OTP or verification email to{' '}
              <strong className="text-[var(--text-secondary)]">{data.email}</strong>.
            </span>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-0.5">
            {data.messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 p-3 space-y-2"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--text-primary)] break-words">
                      {msg.subject}
                    </p>
                    <p className="text-[11px] text-[var(--text-tertiary)] truncate">
                      From: {msg.from}
                    </p>
                  </div>

                  {msg.otps.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {msg.otps.map((otp) => (
                        <button
                          key={`${msg.id}-${otp}`}
                          type="button"
                          onClick={() => void copyText(`msg-${msg.id}-${otp}`, otp)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] font-mono text-xs font-semibold"
                          title="Copy OTP"
                        >
                          <span>OTP: {otp}</span>
                          {copiedKey === `msg-${msg.id}-${otp}` ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {msg.text && (
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap break-words">
                    {msg.text}
                  </p>
                )}

                {msg.links.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {msg.links.map((link, idx) => (
                      <a
                        key={`${msg.id}-link-${idx}`}
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px] text-[var(--accent)] hover:underline max-w-full truncate"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate max-w-[260px]">{link}</span>
                      </a>
                    ))}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
