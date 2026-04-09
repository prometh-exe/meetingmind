import { useMeeting } from '../context/MeetingContext.jsx';
import { useAnalyze } from '../hooks/useAnalyze.js';
import SummaryCard from './SummaryCard.jsx';
import ActionItemsTable from './ActionItemsTable.jsx';
import DecisionsPanel from './DecisionsPanel.jsx';
import SpeakerInsights from './SpeakerInsights.jsx';
import RisksPanel from './RisksPanel.jsx';
import ExportMenu from './ExportMenu.jsx';

export default function ReportDashboard() {
  const { report, agentTrace } = useMeeting();
  const { reset } = useAnalyze();

  if (!report) return null;

  const totalDuration = agentTrace
    .filter(t => t.status !== 'running' && t.duration_ms)
    .reduce((sum, t) => sum + t.duration_ms, 0);

  const errorCount = agentTrace.filter(t => t.status === 'error').length;

  return (
    <div className="min-h-screen pb-20 animate-fade-in">
      {/* Top bar */}
      <div className="sticky top-0 z-40 backdrop-blur-xl border-b"
           style={{ background: 'rgba(237,232,220,0.9)', borderColor: 'rgba(43,31,14,0.08)' }}>
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              id="back-btn"
              onClick={reset}
              className="p-2 rounded-lg hover:bg-surface-400/10 transition-colors flex-shrink-0"
              title="New Analysis"
            >
              <svg className="w-5 h-5 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-2xl tracking-wide text-surface-800 truncate">
                {(report.metadata?.title || 'Meeting Report').toUpperCase()}
              </h1>
              <div className="flex items-center gap-3 text-xs text-surface-500">
                <span>{report.participants?.length || 0} participants</span>
                <span>·</span>
                <span>{report.action_items?.length || 0} action items</span>
                <span>·</span>
                <span>{report.key_decisions?.length || 0} decisions</span>
                {totalDuration > 0 && (
                  <>
                    <span>·</span>
                    <span>Processed in {(totalDuration / 1000).toFixed(1)}s</span>
                  </>
                )}
              </div>
            </div>
          </div>
          <ExportMenu report={report} />
        </div>
      </div>

      {/* Report content */}
      <div className="max-w-5xl mx-auto px-4 pt-6 space-y-6">
        {/* Pipeline status (compact) */}
        {agentTrace.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-2">
            {agentTrace
              .filter(t => t.status !== 'running')
              .map((trace, idx) => (
                <span
                  key={idx}
                  className={`text-[10px] px-2 py-1 rounded-md font-medium ${
                    trace.status === 'success'
                      ? 'bg-emerald-100 text-emerald-700'
                      : trace.status === 'warning'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-red-100 text-red-700'
                  }`}
                  title={trace.notes}
                >
                  {trace.agent?.replace('Agent', '')}
                  {trace.duration_ms ? ` ${trace.duration_ms}ms` : ''}
                </span>
              ))}
            {errorCount > 0 && (
              <span className="text-[10px] text-red-500 ml-1">
                ({errorCount} agent{errorCount > 1 ? 's' : ''} had errors)
              </span>
            )}
          </div>
        )}

        {/* Summary */}
        <SummaryCard summary={report.summary} metadata={report.metadata} />

        {/* Two-column layout for decisions and actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <DecisionsPanel decisions={report.key_decisions} />
          <RisksPanel
            risks={report.risks_and_blockers}
            followUpTopics={report.follow_up_topics}
          />
        </div>

        {/* Action Items (full width) */}
        <ActionItemsTable
          actionItems={report.action_items}
          participants={report.participants}
        />

        {/* Speaker Insights */}
        <SpeakerInsights
          insights={report.speaker_insights}
          participants={report.participants}
        />
      </div>
    </div>
  );
}
