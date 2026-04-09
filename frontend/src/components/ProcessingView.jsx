import { useMeeting } from '../context/MeetingContext.jsx';

const AGENT_CONFIG = [
  { key: 'SpeakerAgent', label: 'Speaker ID', icon: '👥', color: 'from-orange-600 to-amber-700' },
  { key: 'ContextAgent', label: 'Context', icon: '🧩', color: 'from-stone-600 to-stone-800' },
  { key: 'DecisionAgent', label: 'Decisions', icon: '⚖️', color: 'from-amber-600 to-yellow-700' },
  { key: 'ActionAgent', label: 'Actions', icon: '📋', color: 'from-emerald-600 to-green-700' },
  { key: 'OwnershipAgent', label: 'Ownership', icon: '🎯', color: 'from-red-600 to-orange-700' },
  { key: 'PriorityAgent', label: 'Priority', icon: '🔥', color: 'from-orange-600 to-red-700' },
  { key: 'SummaryAgent', label: 'Summary', icon: '📝', color: 'from-stone-600 to-stone-700' },
  { key: 'ValidationAgent', label: 'Validation', icon: '✅', color: 'from-emerald-600 to-green-700' },
];

function getAgentStatus(agentKey, trace) {
  const entries = trace.filter(t => t.agent === agentKey);
  if (entries.length === 0) return 'pending';
  const last = entries[entries.length - 1];
  return last.status;
}

function StatusIndicator({ status }) {
  if (status === 'pending') {
    return (
      <div className="w-6 h-6 rounded-full border-2 border-surface-400/30 flex items-center justify-center">
        <div className="w-2 h-2 rounded-full bg-surface-400/40" />
      </div>
    );
  }
  if (status === 'running') {
    return (
      <div className="w-6 h-6 rounded-full border-2 border-accent-violet flex items-center justify-center animate-pulse-soft">
        <div className="w-2.5 h-2.5 rounded-full bg-accent-violet animate-ping" />
      </div>
    );
  }
  if (status === 'success') {
    return (
      <div className="w-6 h-6 rounded-full bg-emerald-100 border-2 border-emerald-500 flex items-center justify-center">
        <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      </div>
    );
  }
  if (status === 'warning') {
    return (
      <div className="w-6 h-6 rounded-full bg-amber-100 border-2 border-amber-500 flex items-center justify-center">
        <svg className="w-3.5 h-3.5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01" />
        </svg>
      </div>
    );
  }
  return (
    <div className="w-6 h-6 rounded-full bg-red-100 border-2 border-red-500 flex items-center justify-center">
      <svg className="w-3.5 h-3.5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </div>
  );
}

export default function ProcessingView() {
  const { agentTrace } = useMeeting();

  const completedCount = AGENT_CONFIG.filter(a => {
    const s = getAgentStatus(a.key, agentTrace);
    return s === 'success' || s === 'warning' || s === 'error';
  }).length;

  const progress = (completedCount / AGENT_CONFIG.length) * 100;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 animate-fade-in">
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-5 animate-pulse-soft"
             style={{ background: '#C84B1A' }}>
          <svg className="w-8 h-8 text-white animate-spin-slow" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
          </svg>
        </div>
        <h2 className="font-display text-4xl tracking-wide text-surface-800 mb-2">PROCESSING TRANSCRIPT</h2>
        <p className="text-surface-500 text-sm tracking-wide uppercase">
          {completedCount} of {AGENT_CONFIG.length} agents completed
        </p>
      </div>

      {/* Progress bar */}
      <div className="w-full max-w-lg mb-8">
        <div className="h-1.5 bg-surface-400/20 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700 ease-out"
            style={{ width: `${progress}%`, background: '#C84B1A' }}
          />
        </div>
      </div>

      {/* Agent pipeline visualization */}
      <div className="w-full max-w-lg space-y-3">
        {AGENT_CONFIG.map((agent, idx) => {
          const status = getAgentStatus(agent.key, agentTrace);
          const traceEntry = [...agentTrace].reverse().find(t => t.agent === agent.key && t.status !== 'running');
          const isParallelStart = idx === 4;

          return (
            <div key={agent.key}>
              {isParallelStart && (
                <div className="flex items-center gap-2 mb-3 mt-1">
                  <div className="flex-1 h-px bg-surface-400/20" />
                  <span className="text-[10px] text-surface-500 uppercase tracking-wider font-medium">parallel</span>
                  <div className="flex-1 h-px bg-surface-400/20" />
                </div>
              )}
              {idx === 6 && (
                <div className="flex items-center gap-2 mb-3 mt-1">
                  <div className="flex-1 h-px bg-surface-400/20" />
                  <span className="text-[10px] text-surface-500 uppercase tracking-wider font-medium">sequential</span>
                  <div className="flex-1 h-px bg-surface-400/20" />
                </div>
              )}
              <div
                className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 ${
                  status === 'running'
                    ? 'bg-white/80 border border-accent-violet/30 shadow-glow-violet'
                    : status === 'success' || status === 'warning'
                      ? 'bg-white/50 border border-surface-400/15'
                      : 'bg-transparent border border-transparent'
                }`}
              >
                <StatusIndicator status={status} />
                <span className="text-lg">{agent.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-medium ${
                      status === 'pending' ? 'text-surface-500' : 'text-surface-800'
                    }`}>
                      {agent.label}
                    </span>
                    {status === 'running' && (
                      <span className="text-[10px] font-medium uppercase tracking-wider animate-pulse-soft"
                            style={{ color: '#C84B1A' }}>
                        Processing
                      </span>
                    )}
                  </div>
                  {traceEntry?.notes && (
                    <p className="text-xs text-surface-500 mt-0.5 truncate">
                      {traceEntry.notes}
                    </p>
                  )}
                </div>
                {traceEntry?.duration_ms != null && (
                  <span className="text-xs text-surface-500 font-mono tabular-nums">
                    {traceEntry.duration_ms}ms
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
