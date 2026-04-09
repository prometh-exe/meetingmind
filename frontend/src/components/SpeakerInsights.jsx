const ENGAGEMENT_COLOR = {
  high: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',
  low: 'bg-stone-100 text-stone-600 border-stone-200',
};

export default function SpeakerInsights({ insights, participants }) {
  if (!insights || insights.length === 0) {
    return (
      <div className="glass-card p-6 animate-fade-in-up">
        <h2 className="section-title">
          <svg className="w-5 h-5 text-accent-sky" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          Speaker Insights
        </h2>
        <p className="text-surface-500 text-sm mt-3">No speaker-level insights available.</p>
      </div>
    );
  }

  const pMap = new Map((participants || []).map(p => [p.id, p]));

  return (
    <div className="glass-card p-6 animate-fade-in-up">
      <h2 className="section-title mb-5">
        <svg className="w-5 h-5 text-accent-sky" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
        Speaker Insights
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {insights.map((insight) => {
          const participant = pMap.get(insight.participant_id);
          const name = participant?.display_name || insight.participant_id;
          const role = participant?.role || '';
          const weight = participant?.speaking_weight || 0;
          const engCfg = ENGAGEMENT_COLOR[insight.engagement_level] || ENGAGEMENT_COLOR.medium;

          return (
            <div
              key={insight.participant_id}
              className="bg-white/40 border border-surface-400/15 rounded-xl p-4 hover:border-accent-violet/20 transition-all"
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white"
                       style={{ background: '#C84B1A' }}>
                    {name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-surface-800">{name}</p>
                    {role && <p className="text-[11px] text-surface-500">{role}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {weight > 0 && (
                    <span className="text-[10px] text-surface-500 font-mono">{weight}%</span>
                  )}
                  <span className={`badge border text-[10px] ${engCfg}`}>
                    {insight.engagement_level}
                  </span>
                </div>
              </div>

              {/* Speaking weight bar */}
              {weight > 0 && (
                <div className="h-1 bg-surface-400/15 rounded-full mb-3 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${weight}%`, background: '#C84B1A' }}
                  />
                </div>
              )}

              {/* Concerns */}
              {insight.concerns_raised && insight.concerns_raised.length > 0 && (
                <div className="mb-2">
                  <p className="text-[10px] font-semibold text-red-600 uppercase tracking-wider mb-1">Concerns</p>
                  <ul className="space-y-0.5">
                    {insight.concerns_raised.map((c, i) => (
                      <li key={i} className="text-xs text-surface-600 flex items-start gap-1.5">
                        <span className="text-red-400 mt-1">•</span>
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Commitments */}
              {insight.commitments_made && insight.commitments_made.length > 0 && (
                <div className="mb-2">
                  <p className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wider mb-1">Commitments</p>
                  <ul className="space-y-0.5">
                    {insight.commitments_made.map((c, i) => (
                      <li key={i} className="text-xs text-surface-600 flex items-start gap-1.5">
                        <span className="text-emerald-500 mt-1">✓</span>
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Unresolved questions */}
              {insight.questions_unresolved && insight.questions_unresolved.length > 0 && (
                <div>
                  <p className="text-[10px] font-semibold text-amber-600 uppercase tracking-wider mb-1">Open Questions</p>
                  <ul className="space-y-0.5">
                    {insight.questions_unresolved.map((q, i) => (
                      <li key={i} className="text-xs text-surface-600 flex items-start gap-1.5">
                        <span className="text-amber-500 mt-1">?</span>
                        <span>{q}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
