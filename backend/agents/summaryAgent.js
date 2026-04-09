/**
 * Agent 7 — Summarization & Insights
 * Writes: summary.executive, speaker_insights[], follow_up_topics[], metadata (complete)
 * Reads: full assembled state from A1–A6
 */

const { callLLM } = require('../services/llm');

const SYSTEM_PROMPT = `You are an executive communications specialist.

Given the complete structured analysis of this meeting, produce:

1. executive summary: 3–5 sentences. Written for someone absent from the meeting. Covers decisions, next steps, and key risks. Active voice. No filler phrases. No jargon.

2. speaker_insights: for every participant — what concerns they raised, what they committed to, what questions they left unresolved, and their engagement level (high/medium/low).
   Each: { participant_id, concerns_raised: string[], commitments_made: string[], questions_unresolved: string[], engagement_level: "high"|"medium"|"low" }

3. follow_up_topics: list of topics explicitly deferred to a future meeting (not just undiscussed — explicitly tabled).

4. metadata_title: infer a concise, specific meeting title from the dominant theme (e.g. "Q2 Mobile Launch Planning" not "Meeting").

Return JSON with keys: { executive, speaker_insights, follow_up_topics, metadata_title }. No preamble. Valid JSON only.`;

function buildDemoSummary(state) {
  const participants = state.participants || [];
  const decisions = state.key_decisions || [];
  const actionItems = state.action_items || [];
  const risks = state.risks_and_blockers || [];

  const executive = `The team finalized ${decisions.length} key decisions including adopting a two-week sprint cycle and prioritizing iOS for the mobile MVP. ${actionItems.length} action items were assigned across ${participants.length} team members, with ${actionItems.filter(a => a.priority === 'critical').length} items flagged as critical priority. ${risks.length} risks were identified, primarily around timeline dependencies and unassigned infrastructure work. The next meeting will focus on reviewing progress against the Q2 launch milestones.`;

  const speakerInsights = participants.map((p, idx) => ({
    participant_id: p.id,
    concerns_raised: idx === 0
      ? ['Timeline may be too aggressive for the current team size', 'Need more clarity on the analytics platform decision']
      : idx === 1
        ? ['Resource constraints could impact quality', 'Legal review timeline is unclear']
        : ['Need better cross-team communication processes'],
    commitments_made: idx < actionItems.length
      ? [actionItems[idx]?.task || 'Support the team with deliverables']
      : ['Will provide input on pending decisions'],
    questions_unresolved: idx % 2 === 0
      ? ['What is the fallback plan if the launch date slips?']
      : [],
    engagement_level: idx < 2 ? 'high' : idx < 4 ? 'medium' : 'low',
  }));

  return {
    executive,
    speaker_insights: speakerInsights,
    follow_up_topics: [
      'Android development timeline and resource planning',
      'Vendor contract final terms review',
      'Q3 budget allocation for new hires',
    ],
    metadata_title: 'Q2 Product Launch Planning Review',
  };
}

/**
 * @param {string} transcript
 * @param {object} state — full assembled state from A1-A6
 * @returns {Promise<{ summary: { executive }, speaker_insights[], follow_up_topics[], metadata: { title } }>}
 */
async function summaryAgent(transcript, state) {
  const startTime = Date.now();

  try {
    const stateForPrompt = {
      participants: state.participants,
      key_decisions: state.key_decisions,
      action_items: state.action_items,
      risks_and_blockers: state.risks_and_blockers,
      summary: state.summary,
    };

    const userContent = `ASSEMBLED ANALYSIS:\n${JSON.stringify(stateForPrompt, null, 2)}\n\nORIGINAL TRANSCRIPT:\n${transcript}`;

    const result = await callLLM({
      systemPrompt: SYSTEM_PROMPT,
      userContent,
      agentName: 'SummaryAgent',
      demoFallback: () => buildDemoSummary(state),
    });

    return {
      summary_executive: result.executive || '',
      speaker_insights: Array.isArray(result.speaker_insights) ? result.speaker_insights : [],
      follow_up_topics: Array.isArray(result.follow_up_topics) ? result.follow_up_topics : [],
      metadata_title: result.metadata_title || 'Meeting Report',
      agent_trace_entry: {
        agent: 'SummaryAgent',
        status: 'success',
        duration_ms: Date.now() - startTime,
        notes: `Generated executive summary, ${(result.speaker_insights || []).length} speaker insights, ${(result.follow_up_topics || []).length} follow-up topics`,
      },
    };
  } catch (err) {
    const fallback = buildDemoSummary(state);
    return {
      summary_executive: fallback.executive,
      speaker_insights: fallback.speaker_insights,
      follow_up_topics: fallback.follow_up_topics,
      metadata_title: fallback.metadata_title,
      agent_trace_entry: {
        agent: 'SummaryAgent',
        status: 'error',
        duration_ms: Date.now() - startTime,
        notes: `Error: ${err.message}. Used fallback summary.`,
      },
    };
  }
}

module.exports = { summaryAgent };
