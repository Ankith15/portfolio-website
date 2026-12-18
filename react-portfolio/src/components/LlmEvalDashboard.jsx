import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Activity,
  X,
  RefreshCw,
  Cpu,
  Clock,
  Zap,
  Database,
  CheckCircle2,
  AlertTriangle,
  Layers,
  MessageSquare,
  ThumbsUp,
  ThumbsDown,
  Wrench,
  RotateCcw,
} from 'lucide-react';
import { fetchLlmEvalData, resolveLlmLog } from '../services/portfolioApi';
import FormattedMessage from './Chatbot/FormattedMessage';

const PROVIDER_META = {
  cache: {
    label: 'Query Cache',
    tier: 'Tier 0 Cache (0 tok)',
    badgeClass: 'bg-cyan-400/15 text-cyan-200 border-cyan-400/35',
    dotClass: 'bg-cyan-400',
  },
  cohere: {
    label: 'Cohere',
    tier: 'Primary LLM',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    dotClass: 'bg-emerald-400',
  },
  workers_ai: {
    label: 'Workers AI',
    tier: 'Backup 1',
    badgeClass: 'bg-amber-400/15 text-amber-200 border-amber-400/35',
    dotClass: 'bg-amber-400',
  },
  grounded_retrieval: {
    label: 'Grounded Retrieval',
    tier: 'Backup 2',
    badgeClass: 'bg-sky-400/15 text-sky-200 border-sky-400/30',
    dotClass: 'bg-sky-400',
  },
};

function formatDateTime(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString();
}

export default function LlmEvalDashboard({ isOpen, onClose }) {
  const [evalData, setEvalData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeFilter, setActiveFilter] = useState('all');
  const [expandedLogId, setExpandedLogId] = useState(null);
  const [resolvingId, setResolvingId] = useState(null);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const loadTelemetry = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchLlmEvalData(50);
      setEvalData(data);
      setLastSyncedAt(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    } catch (err) {
      setError(err?.message || 'Unable to load LLM evaluation metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;
    const timer = setTimeout(() => {
      loadTelemetry();
    }, 0);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, loadTelemetry, onClose]);

  const handleToggleResolve = async (log) => {
    const nextStatus = log.resolution_status === 'resolved' ? 'open' : 'resolved';
    setResolvingId(log.id);
    setError(null);
    try {
      await resolveLlmLog(log.id, nextStatus);
      await loadTelemetry();
    } catch (err) {
      setError(err?.message || 'Unable to update query resolution status.');
    } finally {
      setResolvingId(null);
    }
  };

  const summary = evalData?.summary || {
    total_queries: 0,
    total_tokens: 0,
    total_input_tokens: 0,
    total_output_tokens: 0,
    total_tokens_saved: 0,
    avg_latency_ms: 0,
    cohere_queries: 0,
    cache_hits: 0,
    cache_hit_rate_pct: 0,
    workers_ai_queries: 0,
    retrieval_fallback_queries: 0,
    primary_rate_pct: 0,
    thumbs_up_count: 0,
    thumbs_down_count: 0,
    unresolved_thumbs_down: 0,
    resolved_thumbs_down: 0,
  };

  const allLogs = useMemo(() => evalData?.logs || [], [evalData]);
  const filteredLogs = useMemo(() => {
    if (activeFilter === 'all') return allLogs;
    if (activeFilter === 'needs_review') {
      return allLogs.filter(
        (l) => l.feedback === 'down' && (l.resolution_status || 'open') !== 'resolved'
      );
    }
    if (activeFilter === 'resolved_dev') {
      return allLogs.filter(
        (l) => l.feedback === 'down' && l.resolution_status === 'resolved'
      );
    }
    if (activeFilter === 'thumbs_up') {
      return allLogs.filter((l) => l.feedback === 'up');
    }
    return allLogs.filter((l) => l.provider === activeFilter);
  }, [allLogs, activeFilter]);

  if (!isOpen) return null;

  const totalQ = Math.max(1, Number(summary.total_queries || 0));
  const cacheHits = Number(summary.cache_hits || 0);
  const tokensSaved = Number(summary.total_tokens_saved || 0);
  const cachePct = summary.total_queries ? Math.round((cacheHits / totalQ) * 100) : 0;
  const coherePct = summary.total_queries ? Math.round((summary.cohere_queries / totalQ) * 100) : 0;
  const workersAiPct = summary.total_queries ? Math.round((summary.workers_ai_queries / totalQ) * 100) : 0;
  const retrievalPct = summary.total_queries
    ? Math.max(0, 100 - cachePct - coherePct - workersAiPct)
    : 0;

  const unresolvedCount = Number(summary.unresolved_thumbs_down || 0);
  const totalThumbsDown = Number(summary.thumbs_down_count || 0);
  const resolvedCount = Number(summary.resolved_thumbs_down || 0);
  const thumbsUpCount = Number(summary.thumbs_up_count || 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="LLM Evaluation Dashboard"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl bg-[#0D2417] text-[#F2EBDC] border border-white/15 shadow-[0_28px_80px_rgba(0,0,0,0.55)] overflow-hidden">
        {/* Top Bar */}
        <header className="px-5 py-4 bg-[#12301F] border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-400/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                  LLM Evaluation &amp; Telemetry
                </h2>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-['JetBrains_Mono',monospace] bg-emerald-400/15 text-emerald-300 border border-emerald-400/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live DB Logs
                </span>
                {unresolvedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveFilter('needs_review')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-['JetBrains_Mono',monospace] bg-rose-500/20 text-rose-200 border border-rose-400/40 hover:bg-rose-500/30 transition-colors cursor-pointer"
                  >
                    <ThumbsDown className="w-3 h-3" />
                    <span>{unresolvedCount} Unsatisfied</span>
                  </button>
                )}
              </div>
              <p className="text-xs text-[#D5DECE]/80 mt-0.5">
                Cohere Primary (<code className="font-['JetBrains_Mono',monospace] text-emerald-300">command-a-03-2025</code>)
                {' '}→ Cloudflare Workers AI Backup (<code className="font-['JetBrains_Mono',monospace] text-amber-200">llama-3.3-70b</code>)
                {' '}→ Grounded Retrieval
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {lastSyncedAt && (
              <span className="hidden sm:inline font-['JetBrains_Mono',monospace] text-[11px] text-[#A3B899]">
                Synced {lastSyncedAt}
              </span>
            )}
            <button
              type="button"
              onClick={loadTelemetry}
              disabled={loading}
              aria-label="Refresh LLM telemetry"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/10 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close LLM Evaluation Dashboard"
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 chat-scrollbar">
          {error && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-red-500/15 border border-red-400/30 text-red-200 text-xs">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={loadTelemetry}
                className="px-3 py-1 rounded-md bg-red-500/20 hover:bg-red-500/30 font-semibold cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {/* Unsatisfied User Questions Developer Alert Banner */}
          {unresolvedCount > 0 ? (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-100"
            >
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-rose-500/25 border border-rose-400/35 flex items-center justify-center text-rose-200 shrink-0 mt-0.5">
                  <ThumbsDown className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">
                    There {unresolvedCount === 1 ? 'is' : 'are'}{' '}
                    <span className="font-['JetBrains_Mono',monospace] text-rose-200 underline decoration-rose-400/60">
                      {unresolvedCount} {unresolvedCount === 1 ? 'question' : 'questions'}
                    </span>{' '}
                    where visitors were not satisfied — please look into{' '}
                    {unresolvedCount === 1 ? 'it' : 'them'}.
                  </p>
                  <p className="text-xs text-rose-200/85 mt-0.5">
                    Click <span className="font-semibold text-white">Considered for Dev (Resolve)</span> after improving a flagged query to reduce this open queue while keeping the thumbs-down record intact in the database.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveFilter('needs_review')}
                className="px-3.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer shrink-0"
              >
                Review Unsatisfied ({unresolvedCount})
              </button>
            </div>
          ) : totalThumbsDown > 0 ? (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-500/12 border border-emerald-400/30 text-emerald-100 text-xs"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  All <strong className="font-['JetBrains_Mono',monospace]">{totalThumbsDown}</strong>{' '}
                  thumbs-down queries recorded in DB have been considered for development (<strong>0 open</strong> critical alerts remaining).
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveFilter('resolved_dev')}
                className="px-3 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 font-semibold transition-colors cursor-pointer"
              >
                View Resolved ({resolvedCount})
              </button>
            </div>
          ) : null}

          {/* KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            <div className="p-4 rounded-xl bg-[#12301F] border border-white/10">
              <div className="flex items-center justify-between text-xs text-[#A3B899]">
                <span>Total Queries</span>
                <MessageSquare className="w-4 h-4 text-emerald-300" />
              </div>
              <p className="mt-2 text-2xl font-bold font-['JetBrains_Mono',monospace] text-white">
                {formatNumber(summary.total_queries)}
              </p>
              <p className="mt-1 text-[11px] text-[#D5DECE]/75 font-['JetBrains_Mono',monospace]">
                {formatNumber(summary.cohere_queries)} Cohere • {formatNumber(cacheHits)} Cache
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#12301F] border border-white/10">
              <div className="flex items-center justify-between text-xs text-[#A3B899]">
                <span>Primary Hit Rate</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="mt-2 text-2xl font-bold font-['JetBrains_Mono',monospace] text-emerald-300">
                {summary.primary_rate_pct ?? 0}%
              </p>
              <p className="mt-1 text-[11px] text-[#D5DECE]/75 font-['JetBrains_Mono',monospace]">
                {summary.cache_hit_rate_pct ?? 0}% repeat cache hits
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#12301F] border border-white/10">
              <div className="flex items-center justify-between text-xs text-[#A3B899]">
                <span>Avg Latency</span>
                <Clock className="w-4 h-4 text-amber-300" />
              </div>
              <p className="mt-2 text-2xl font-bold font-['JetBrains_Mono',monospace] text-white">
                {formatNumber(summary.avg_latency_ms)} ms
              </p>
              <p className="mt-1 text-[11px] text-[#D5DECE]/75 font-['JetBrains_Mono',monospace]">
                LLM + cache response time
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#12301F] border border-white/10">
              <div className="flex items-center justify-between text-xs text-[#A3B899]">
                <span>Billed / Saved Tokens</span>
                <Zap className="w-4 h-4 text-[#F2EBDC]" />
              </div>
              <p className="mt-2 text-2xl font-bold font-['JetBrains_Mono',monospace] text-white">
                {formatNumber(summary.total_tokens)}
              </p>
              <p className="mt-1 text-[11px] text-cyan-300 font-['JetBrains_Mono',monospace]">
                {formatNumber(tokensSaved)} tok saved via cache
              </p>
            </div>

            <div
              className={`p-4 rounded-xl border col-span-2 sm:col-span-1 ${
                unresolvedCount > 0
                  ? 'bg-rose-950/35 border-rose-400/35'
                  : 'bg-[#12301F] border-white/10'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-[#A3B899]">
                <span>Critical Thumbs Down</span>
                <ThumbsDown
                  className={`w-4 h-4 ${unresolvedCount > 0 ? 'text-rose-400' : 'text-[#A3B899]'}`}
                />
              </div>
              <p
                className={`mt-2 text-2xl font-bold font-['JetBrains_Mono',monospace] ${
                  unresolvedCount > 0 ? 'text-rose-300' : 'text-emerald-300'
                }`}
              >
                {formatNumber(unresolvedCount)}{' '}
                <span className="text-xs font-normal text-[#D5DECE]/75">open</span>
              </p>
              <p className="mt-1 text-[11px] text-[#D5DECE]/75 font-['JetBrains_Mono',monospace]">
                {formatNumber(thumbsUpCount)} 👍 • {formatNumber(totalThumbsDown)} 👎 DB ({formatNumber(resolvedCount)} dev)
              </p>
            </div>
          </div>

          {/* 4-Tier Routing Pipeline (Cache + 3 AI Tiers) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-xl bg-[#12301F]/80 border border-cyan-400/20 flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-cyan-400/15 text-cyan-200 flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white">Tier 0: Query Cache</span>
                  <span className="text-[10px] font-['JetBrains_Mono',monospace] px-1.5 py-0.5 rounded bg-cyan-400/15 text-cyan-200">
                    {cachePct}%
                  </span>
                </div>
                <p className="text-[11px] font-['JetBrains_Mono',monospace] text-[#A3B899] truncate mt-0.5">
                  d1-query-cache • 24h TTL
                </p>
                <p className="text-[11px] text-[#D5DECE]/70 mt-1">
                  {formatNumber(cacheHits)} cache hits • {formatNumber(tokensSaved)} tok saved.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#12301F]/80 border border-white/10 flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-300 flex items-center justify-center shrink-0">
                <Cpu className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white">Tier 1: Cohere Primary</span>
                  <span className="text-[10px] font-['JetBrains_Mono',monospace] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                    {coherePct}%
                  </span>
                </div>
                <p className="text-[11px] font-['JetBrains_Mono',monospace] text-[#A3B899] truncate mt-0.5">
                  command-a-03-2025
                </p>
                <p className="text-[11px] text-[#D5DECE]/70 mt-1">
                  Mainstream grounded generation via Cohere API v2.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#12301F]/80 border border-white/10 flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-400/15 text-amber-200 flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white">Tier 2: Workers AI Backup</span>
                  <span className="text-[10px] font-['JetBrains_Mono',monospace] px-1.5 py-0.5 rounded bg-amber-400/15 text-amber-200">
                    {workersAiPct}%
                  </span>
                </div>
                <p className="text-[11px] font-['JetBrains_Mono',monospace] text-[#A3B899] truncate mt-0.5">
                  llama-3.3-70b-instruct-fp8-fast
                </p>
                <p className="text-[11px] text-[#D5DECE]/70 mt-1">
                  Automatic Cloudflare edge LLM failover if Cohere fails.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#12301F]/80 border border-white/10 flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-sky-400/15 text-sky-200 flex items-center justify-center shrink-0">
                <Database className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white">Tier 3: Grounded Fallback</span>
                  <span className="text-[10px] font-['JetBrains_Mono',monospace] px-1.5 py-0.5 rounded bg-sky-400/15 text-sky-200">
                    {retrievalPct}%
                  </span>
                </div>
                <p className="text-[11px] font-['JetBrains_Mono',monospace] text-[#A3B899] truncate mt-0.5">
                  d1-grounded-retriever
                </p>
                <p className="text-[11px] text-[#D5DECE]/70 mt-1">
                  Zero-hallucination deterministic DB fallback if all LLMs are offline.
                </p>
              </div>
            </div>
          </div>

          {/* Distribution Progress Bar */}
          {summary.total_queries > 0 && (
            <div className="p-3.5 rounded-xl bg-[#12301F]/60 border border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#D5DECE] mb-2">
                <span className="font-semibold">Traffic Routing Split</span>
                <span className="font-['JetBrains_Mono',monospace] text-[#A3B899]">
                  Cache {cacheHits} • Cohere {summary.cohere_queries} • Workers AI {summary.workers_ai_queries} • Retrieval {summary.retrieval_fallback_queries}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden flex">
                {cacheHits > 0 && (
                  <div
                    style={{ width: `${(cacheHits / totalQ) * 100}%` }}
                    className="bg-cyan-400 transition-all duration-300"
                    title={`Query Cache: ${cacheHits}`}
                  />
                )}
                {summary.cohere_queries > 0 && (
                  <div
                    style={{ width: `${(summary.cohere_queries / totalQ) * 100}%` }}
                    className="bg-emerald-400 transition-all duration-300"
                    title={`Cohere: ${summary.cohere_queries}`}
                  />
                )}
                {summary.workers_ai_queries > 0 && (
                  <div
                    style={{ width: `${(summary.workers_ai_queries / totalQ) * 100}%` }}
                    className="bg-amber-400 transition-all duration-300"
                    title={`Workers AI: ${summary.workers_ai_queries}`}
                  />
                )}
                {summary.retrieval_fallback_queries > 0 && (
                  <div
                    style={{ width: `${(summary.retrieval_fallback_queries / totalQ) * 100}%` }}
                    className="bg-sky-400 transition-all duration-300"
                    title={`Grounded Retrieval: ${summary.retrieval_fallback_queries}`}
                  />
                )}
              </div>
            </div>
          )}

          {/* Filter Pills + Logs Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <span>Recorded Prompt Traces</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-['JetBrains_Mono',monospace] bg-white/10 text-[#D5DECE]">
                {filteredLogs.length}
              </span>
            </h3>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'all', label: 'All' },
                {
                  key: 'needs_review',
                  label: `Needs Attention (${unresolvedCount})`,
                  accent: unresolvedCount > 0,
                },
                { key: 'resolved_dev', label: `Considered for Dev (${resolvedCount})` },
                { key: 'thumbs_up', label: `Thumbs Up (${thumbsUpCount})` },
                { key: 'cache', label: `Cache Hits (${cacheHits})` },
                { key: 'cohere', label: 'Cohere' },
                { key: 'workers_ai', label: 'Workers AI' },
                { key: 'grounded_retrieval', label: 'Retrieval Fallback' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveFilter(tab.key)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    activeFilter === tab.key
                      ? 'bg-[#F2EBDC] text-[#12301F] font-semibold'
                      : tab.accent
                      ? 'bg-rose-500/20 text-rose-200 border border-rose-400/35 hover:bg-rose-500/30'
                      : 'bg-white/10 text-[#D5DECE] hover:bg-white/15'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Logs List */}
          {loading && !evalData ? (
            <div className="py-12 text-center text-sm text-[#A3B899]">
              Loading live evaluation telemetry...
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="py-12 px-4 text-center rounded-xl border border-dashed border-white/15 bg-[#12301F]/40">
              <p className="text-sm font-semibold text-white">No matching LLM traces</p>
              <p className="text-xs text-[#A3B899] mt-1">
                {activeFilter === 'needs_review'
                  ? 'No unresolved thumbs-down questions left to triage.'
                  : 'Ask the portfolio AI chatbot a question and rate its answer to see telemetry and feedback here.'}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredLogs.map((log) => {
                const meta = PROVIDER_META[log.provider] || PROVIDER_META.grounded_retrieval;
                const isExpanded = expandedLogId === log.id;
                const isThumbsDown = log.feedback === 'down';
                const isThumbsUp = log.feedback === 'up';
                const isResolved = log.resolution_status === 'resolved';

                return (
                  <div
                    key={log.id}
                    className={`rounded-xl border transition-colors p-3.5 ${
                      isThumbsDown && !isResolved
                        ? 'bg-rose-950/25 border-rose-400/35 hover:border-rose-300/60'
                        : 'bg-[#12301F] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex-1 min-w-[220px]">
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${meta.badgeClass}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                            {meta.label}
                          </span>
                          <span className="font-['JetBrains_Mono',monospace] text-[11px] text-[#A3B899]">
                            {log.model}
                          </span>
                          <span className="font-['JetBrains_Mono',monospace] text-[10px] px-2 py-0.5 rounded bg-white/5 text-[#D5DECE]/80 border border-white/10">
                            {log.status}
                          </span>

                          {isThumbsUp && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                              <ThumbsUp className="w-3 h-3" />
                              Helpful (DB)
                            </span>
                          )}
                          {isThumbsDown && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/20 text-rose-200 border border-rose-400/35">
                              <ThumbsDown className="w-3 h-3" />
                              Thumbs Down (DB)
                            </span>
                          )}
                          {isThumbsDown && isResolved && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/35">
                              <Wrench className="w-3 h-3" />
                              Considered for Dev • Resolved
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-white leading-snug">
                          “{log.query}”
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-right font-['JetBrains_Mono',monospace] text-xs shrink-0">
                        <div className="px-2.5 py-1 rounded-lg bg-[#0D2417] border border-white/10">
                          <span className="block text-[10px] text-[#A3B899]">Latency</span>
                          <span className="text-white font-semibold">{formatNumber(log.latency_ms)} ms</span>
                        </div>
                        <div className="px-2.5 py-1 rounded-lg bg-[#0D2417] border border-white/10">
                          <span className="block text-[10px] text-[#A3B899]">
                            {log.provider === 'cache' ? 'Tokens Saved' : 'Tokens'}
                          </span>
                          {log.provider === 'cache' ? (
                            <span className="text-cyan-300 font-semibold">
                              0 tok
                              <span className="text-[10px] text-cyan-200/80 ml-1">
                                (saved {formatNumber(log.tokens_saved)})
                              </span>
                            </span>
                          ) : (
                            <>
                              <span className="text-emerald-300 font-semibold">
                                {formatNumber(log.total_tokens)}
                              </span>
                              <span className="text-[10px] text-[#D5DECE]/65 ml-1">
                                ({log.input_tokens}+{log.output_tokens})
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {log.fallback_reason && (
                      <div className="mt-2 px-3 py-1.5 rounded-lg bg-amber-400/10 border border-amber-400/25 text-[11px] text-amber-200 font-['JetBrains_Mono',monospace]">
                        Failover reason: {log.fallback_reason}
                      </div>
                    )}

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A3B899]">
                      <div className="flex flex-wrap items-center gap-2 font-['JetBrains_Mono',monospace]">
                        <span>
                          {formatDateTime(log.created_at)} • total {formatNumber(log.total_latency_ms)}ms • {log.data_source}
                        </span>
                        {isResolved && log.resolved_at && (
                          <span className="text-emerald-300/90">
                            • dev resolved {formatDateTime(log.resolved_at)}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {isThumbsDown && (
                          <button
                            type="button"
                            disabled={resolvingId === log.id}
                            onClick={() => handleToggleResolve(log)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                              isResolved
                                ? 'bg-white/10 hover:bg-white/15 text-[#D5DECE] border border-white/15'
                                : 'bg-emerald-500 hover:bg-emerald-400 text-[#0D2417] font-bold shadow-xs'
                            }`}
                          >
                            {isResolved ? (
                              <>
                                <RotateCcw className="w-3 h-3" />
                                <span>Reopen Issue</span>
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>
                                  {resolvingId === log.id ? 'Updating...' : 'Mark Resolved (Dev)'}
                                </span>
                              </>
                            )}
                          </button>
                        )}

                        {log.reply_preview && (
                          <button
                            type="button"
                            onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                            className="text-emerald-300 hover:text-emerald-200 font-semibold cursor-pointer"
                          >
                            {isExpanded ? 'Hide reply preview ▲' : 'View reply preview ▼'}
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && log.reply_preview && (
                      <div className="mt-2.5 p-3 rounded-lg bg-[#0D2417] border border-white/10 text-xs text-[#F2EBDC]/90 leading-relaxed">
                        <FormattedMessage
                          text={`${log.reply_preview}${log.reply_preview.length >= 395 ? '...' : ''}`}
                          dark
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
