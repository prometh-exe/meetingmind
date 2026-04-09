const SEVERITY_CONFIG = {
  critical: { badge: 'badge-critical', icon: '🔴', border: 'border-l-red-500' },
  high:     { badge: 'badge-high',     icon: '🟠', border: 'border-l-orange-500' },
  medium:   { badge: 'badge-medium',   icon: '🔵', border: 'border-l-amber-500' },
  low:      { badge: 'badge-low',      icon: '⚪', border: 'border-l-stone-400' },
};

export default function RisksPanel({ risks, followUpTopics }) {
  const hasRisks = risks && risks.length > 0;
  const hasTopics = followUpTopics && followUpTopics.length > 0;

  if (!hasRisks && !hasTopics) {
    return null;
  }

  return (
    <div className="glass-card p-6 animate-fade-in-up">
      {/* Risks Section */}
      {hasRisks && (
        <>
          <h2 className="section-title mb-5">
            <svg className="w-5 h-5 text-accent-rose" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            Risks & Blockers
            <span className="text-sm font-normal text-surface-500 ml-1">({risks.length})</span>
          </h2>

          <div className="space-y-3 mb-6">
            {risks.map((risk, idx) => {
              const cfg = SEVERITY_CONFIG[risk.severity] || SEVERITY_CONFIG.medium;

              return (
                <div
                  key={risk.id || idx}
                  className={`bg-white/40 border border-surface-400/15 rounded-xl p-4 border-l-[3px] ${cfg.border}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm text-surface-800 leading-relaxed flex-1">{risk.description}</p>
                    <span className={cfg.badge}>{risk.severity}</span>
                  </div>
                  {risk.mitigation_suggested && (
                    <div className="mt-3 flex items-start gap-2">
                      <svg className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                      <p className="text-xs text-surface-500 leading-relaxed">
                        <span className="font-medium text-emerald-600">Mitigation:</span> {risk.mitigation_suggested}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Follow-up Topics */}
      {hasTopics && (
        <>
          <h3 className="text-sm font-semibold text-surface-700 flex items-center gap-2 mb-3">
            <svg className="w-4 h-4 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            Deferred to Next Meeting
          </h3>
          <ul className="space-y-2">
            {followUpTopics.map((topic, idx) => (
              <li key={idx} className="flex items-start gap-2 text-sm text-surface-600">
                <span className="mt-0.5" style={{ color: '#C84B1A' }}>→</span>
                <span>{topic}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
