import { useState, useRef, useEffect } from 'react';
import { useMeeting, useMeetingDispatch } from '../context/MeetingContext.jsx';
import { useAnalyze } from '../hooks/useAnalyze.js';

const SAMPLE_TRANSCRIPT = `Sarah Chen: Good morning everyone. Let's get started with our Q2 planning session. We have a lot to cover today.

James Rodriguez: Morning Sarah. Before we dive in, I wanted to flag that the mobile team is still waiting on the API specs from backend.

Sarah Chen: Good point. Marcus, can you give us an update on that?

Marcus Thompson: Sure. We're about 80% done with the API documentation. The authentication endpoints are complete, but we still need to finalize the data sync endpoints. I'd say we need another week.

Sarah Chen: A week is too long. The mobile team needs to start integration testing by next Wednesday at the latest. Can we prioritize this?

Marcus Thompson: I can pull in another developer to help. If we do that, I think we can have it done by Friday.

Lisa Park: That would be great. My team has been blocked on the offline sync feature for three days now. We can't make progress without those specs.

James Rodriguez: I want to raise another concern. Our test coverage on the payment module dropped to 62% last sprint. We agreed on an 80% minimum threshold. That's a risk we need to address.

Sarah Chen: Agreed. Who was responsible for the payment module testing?

Marcus Thompson: That was mostly on my team. We got pulled into the API documentation work and had to deprioritize testing. I'll make sure we get back to 80% coverage this sprint.

Sarah Chen: Let's make that a firm commitment. 80% coverage on payment module by end of sprint 14. No exceptions.

Lisa Park: On a related note, I've been looking at the analytics platform options. I've narrowed it down to three vendors — Amplitude, Mixpanel, and a custom solution using Snowflake. I think we should go with Amplitude based on the trial results.

James Rodriguez: I'd prefer Mixpanel. Their pricing is better for our scale.

Sarah Chen: Let's not decide this today. Lisa, can you put together a detailed comparison document with pricing, features, and integration effort? We'll make the final call at next week's meeting.

Lisa Park: Sure, I'll have that ready by Thursday.

Sarah Chen: Great. Now let's talk about the launch timeline. We originally planned for May 15th. Are we still on track?

Marcus Thompson: Honestly, with the API delays, I think we're looking at May 22nd at the earliest.

James Rodriguez: That's going to impact the marketing campaign. We've already committed to media partners for a May 15th announcement.

Sarah Chen: We need to figure this out. Can we do a phased launch? Core features on May 15th, then the full feature set on May 22nd?

Lisa Park: That could work from a product perspective. We'd need to scope exactly what goes in phase one versus phase two.

James Rodriguez: I can work with the marketing team to adjust messaging for a phased approach. Let's go with that plan.

Sarah Chen: Agreed. Let's do a phased launch. James, work with marketing on the adjusted timeline. Lisa, define the phase one and phase two feature sets by Monday. Marcus, the API specs are the top priority — Friday deadline, no slipping.

Marcus Thompson: Got it.

Sarah Chen: One more thing — we need someone to set up the staging environment. It needs to mirror production as closely as possible.

Marcus Thompson: I'll handle that. Should have it ready by mid next week.

Sarah Chen: Perfect. Let's sync again on Friday to check progress. Meeting adjourned.`;

export default function TranscriptInput() {
  const { transcript, error, meetings } = useMeeting();
  const dispatch = useMeetingDispatch();
  const { analyze, fetchMeetings, loadMeeting } = useAnalyze();
  const [localText, setLocalText] = useState(transcript || '');
  const [showHistory, setShowHistory] = useState(false);
  const textareaRef = useRef(null);

  useEffect(() => {
    fetchMeetings();
  }, [fetchMeetings]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  }, []);

  const wordCount = localText.trim().split(/\s+/).filter(w => w.length > 0).length;
  const charCount = localText.length;
  const isValid = wordCount >= 50;

  const handleSubmit = () => {
    if (!isValid) return;
    dispatch({ type: 'SET_TRANSCRIPT', payload: localText });
    analyze(localText);
  };

  const handleLoadSample = () => {
    setLocalText(SAMPLE_TRANSCRIPT);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      handleSubmit();
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 animate-fade-in">
      {/* Header */}
      <div className="text-center mb-10 max-w-2xl">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: '#C84B1A' }}>
            <span className="font-display text-xl text-white leading-none">M</span>
          </div>
          <h1 className="font-display text-5xl tracking-wide" style={{ color: '#C84B1A' }}>
            MEETINGMIND
          </h1>
        </div>
        <p className="text-surface-500 text-sm leading-relaxed tracking-wide uppercase">
          Paste your meeting transcript below. Our 8-agent AI pipeline will extract decisions, action items, risks, and insights in seconds.
        </p>
      </div>

      {/* Error banner */}
      {error && (
        <div className="w-full max-w-3xl mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm animate-fade-in-up">
          <span className="font-medium">Error:</span> {error.message}
          {error.code && <span className="text-red-400 ml-2">({error.code})</span>}
        </div>
      )}

      {/* Transcript input area */}
      <div className="w-full max-w-3xl">
        <div className="glass-card p-1">
          <textarea
            id="transcript-input"
            ref={textareaRef}
            value={localText}
            onChange={(e) => setLocalText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Paste your meeting transcript here...

Example:
Sarah: Let's discuss the Q2 roadmap.
James: I think we should prioritize the mobile app launch..."
            className="w-full min-h-[320px] max-h-[520px] resize-y bg-transparent p-5 text-sm leading-relaxed
                       focus:outline-none font-mono rounded-xl"
            style={{ color: '#2B1F0E', caretColor: '#C84B1A' }}
          />
        </div>

        {/* Footer bar */}
        <div className="flex items-center justify-between mt-4 gap-4 flex-wrap">
          <div className="flex items-center gap-4 text-xs text-surface-500">
            <span>{wordCount.toLocaleString()} words</span>
            <span style={{ color: '#C8BFA8' }}>·</span>
            <span>{charCount.toLocaleString()} characters</span>
            {wordCount > 0 && wordCount < 50 && (
              <span style={{ color: '#C84B1A' }}>
                Need {50 - wordCount} more words (min 50)
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              id="load-sample-btn"
              onClick={handleLoadSample}
              className="btn-secondary text-xs"
            >
              Load Sample
            </button>

            {meetings.length > 0 && (
              <div className="relative">
                <button
                  id="history-btn"
                  onClick={() => setShowHistory(!showHistory)}
                  className="btn-secondary text-xs flex items-center gap-1.5"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  History ({meetings.length})
                </button>

                {showHistory && (
                  <div className="absolute right-0 top-full mt-2 w-72 glass-card p-2 z-50 animate-fade-in-up">
                    <div className="text-xs text-surface-500 px-3 py-1.5 font-medium uppercase tracking-wider">Recent Reports</div>
                    <div className="max-h-48 overflow-y-auto">
                      {meetings.map(m => (
                        <button
                          key={m.id}
                          onClick={() => { loadMeeting(m.id); setShowHistory(false); }}
                          className="w-full text-left px-3 py-2 rounded-lg hover:bg-surface-300/10 transition-colors text-sm"
                        >
                          <div className="text-surface-800 truncate">{m.title}</div>
                          <div className="text-xs text-surface-500 mt-0.5">
                            {new Date(m.created_at).toLocaleDateString(undefined, {
                              month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                            })}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              id="analyze-btn"
              onClick={handleSubmit}
              disabled={!isValid}
              className="btn-primary text-sm flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              Analyze Transcript
            </button>
          </div>
        </div>
      </div>

      {/* Keyboard hint */}
      <p className="mt-6 text-xs text-surface-500">
        Press <kbd className="px-1.5 py-0.5 rounded bg-white/60 border border-surface-400/30 text-surface-700 font-mono text-[10px]">Ctrl</kbd>
        {' + '}
        <kbd className="px-1.5 py-0.5 rounded bg-white/60 border border-surface-400/30 text-surface-700 font-mono text-[10px]">Enter</kbd>
        {' to analyze'}
      </p>
    </div>
  );
}
