const SENTIMENT_CONFIG = {
  positive: { label: 'Positive', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: '😊' },
  neutral:  { label: 'Neutral',  color: 'bg-stone-100 text-stone-600 border-stone-200',     icon: '😐' },
  tense:    { label: 'Tense',    color: 'bg-red-50 text-red-700 border-red-200',             icon: '😬' },
  mixed:    { label: 'Mixed',    color: 'bg-amber-50 text-amber-700 border-amber-200',       icon: '🤔' },
};

export default function SummaryCard({ summary, metadata }) {
  if (!summary) return null;

  const sentimentCfg = SENTIMENT_CONFIG[summary.sentiment] || SENTIMENT_CONFIG.neutral;

  return (
    <div className="glass-card p-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-5">
        <div>
          <h2 className="section-title">
            <svg className="w-5 h-5 text-accent-violet" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Executive Summary
          </h2>
          {metadata?.title && (
            <p className="text-sm text-surface-500 mt-1">{metadata.title}</p>
          )}
        </div>
        <div className={`badge border ${sentimentCfg.color}`}>
          <span>{sentimentCfg.icon}</span>
          <span>{sentimentCfg.label}</span>
        </div>
      </div>

      {/* Executive summary */}
      <p className="text-surface-700 leading-relaxed mb-6">
        {summary.executive}
      </p>

      {/* Metadata chips */}
      {metadata && (
        <div className="flex flex-wrap gap-3 mb-5">
          {metadata.date && (
            <div className="flex items-center gap-1.5 text-xs text-surface-500 bg-white/50 px-3 py-1.5 rounded-lg border border-surface-400/15">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              {metadata.date}
            </div>
          )}
          {metadata.estimated_duration && (
            <div className="flex items-center gap-1.5 text-xs text-surface-500 bg-white/50 px-3 py-1.5 rounded-lg border border-surface-400/15">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {metadata.estimated_duration}
            </div>
          )}
          {metadata.word_count > 0 && (
            <div className="flex items-center gap-1.5 text-xs text-surface-500 bg-white/50 px-3 py-1.5 rounded-lg border border-surface-400/15">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
              </svg>
              {metadata.word_count.toLocaleString()} words
            </div>
          )}
        </div>
      )}

      {/* Discussion arc */}
      {summary.discussion_arc && (
        <div className="border-t border-surface-400/15 pt-4">
          <h3 className="text-xs font-semibold text-surface-500 uppercase tracking-wider mb-2">Discussion Arc</h3>
          <p className="text-sm text-surface-600 leading-relaxed">
            {summary.discussion_arc}
          </p>
        </div>
      )}
    </div>
  );
}
