const IMPACT_BADGE = {
  high:   'bg-red-50 text-red-700 border-red-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',
  low:    'bg-stone-100 text-stone-600 border-stone-200',
};

export default function DecisionsPanel({ decisions }) {
  if (!decisions || decisions.length === 0) {
    return (
      <div className="glass-card p-6 animate-fade-in-up">
        <h2 className="section-title">
          <svg className="w-5 h-5 text-accent-amber" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
          </svg>
          Key Decisions
        </h2>
        <p className="text-surface-500 text-sm mt-3">No finalized decisions detected in this transcript.</p>
      </div>
    );
  }

  return (
    <div className="glass-card p-6 animate-fade-in-up">
      <h2 className="section-title mb-5">
        <svg className="w-5 h-5 text-accent-amber" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
        </svg>
        Key Decisions
        <span className="text-sm font-normal text-surface-500 ml-1">({decisions.length})</span>
      </h2>

      <div className="space-y-4">
        {decisions.map((dec, idx) => (
          <div
            key={dec.id || idx}
            className="bg-white/40 border border-surface-400/15 rounded-xl p-4 hover:border-accent-violet/20 transition-all"
          >
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                   style={{ background: 'rgba(200,75,26,0.1)' }}>
                <span className="text-xs font-bold" style={{ color: '#C84B1A' }}>{idx + 1}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm text-surface-800 font-medium leading-relaxed">{dec.decision}</p>
                  <span className={`badge border flex-shrink-0 ${IMPACT_BADGE[dec.impact] || IMPACT_BADGE.low}`}>
                    {dec.impact}
                  </span>
                </div>

                {dec.rationale && (
                  <p className="text-xs text-surface-500 mt-2 leading-relaxed">
                    <span className="font-medium text-surface-600">Rationale:</span> {dec.rationale}
                  </p>
                )}

                <div className="flex items-center gap-3 mt-2 flex-wrap">
                  {dec.made_by && dec.made_by.length > 0 && (
                    <span className="text-xs text-surface-500 flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      {dec.made_by.join(', ')}
                    </span>
                  )}
                </div>

                {dec.timestamp_hint && (
                  <div className="mt-2 text-xs text-surface-500 italic border-l-2 pl-3"
                       style={{ borderColor: 'rgba(200,75,26,0.3)' }}>
                    "{dec.timestamp_hint}"
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
