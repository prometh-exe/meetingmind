/**
 * Agent 2 — Context & Structure
 * Writes: metadata (partial), summary.discussion_arc, summary.sentiment, internal segment_map
 * Reads: transcript + participants[]
 */

const { callLLM } = require('../services/llm');

const SYSTEM_PROMPT = `You are a meeting structure analyst.

Segment this transcript into logical phases. For each phase identify:
its topic, its type (decision_point/discussion/presentation/conflict/agreement/administrative), the active participants, and the line range.

Then assess the overall sentiment of the meeting as one of: positive/neutral/tense/mixed.

Write discussion_arc as one paragraph describing how the conversation evolved from opening to close.

Also extract: meeting date (if mentioned), any project names, any external deadlines or dependencies referenced.

Return a JSON object with these exact keys:
{
  "segment_map": [{ "topic": string, "type": string, "participants": string[], "line_start": number, "line_end": number }],
  "summary_discussion_arc": string,
  "summary_sentiment": "positive" | "neutral" | "tense" | "mixed",
  "metadata_partial": {
    "date": string,
    "estimated_duration": string,
    "project_names": string[]
  }
}

No preamble. No markdown. Valid JSON only.`;

function buildDemoContext(transcript, participants) {
  const lines = transcript.split('\n').filter(l => l.trim());
  const participantIds = (participants || []).map(p => p.id);
  const third = Math.ceil(lines.length / 3);

  return {
    segment_map: [
      { topic: 'Opening and Agenda Review', type: 'administrative', participants: participantIds.slice(0, 2), line_start: 1, line_end: third },
      { topic: 'Main Discussion', type: 'discussion', participants: participantIds, line_start: third + 1, line_end: third * 2 },
      { topic: 'Decisions and Next Steps', type: 'decision_point', participants: participantIds, line_start: third * 2 + 1, line_end: lines.length },
    ],
    summary_discussion_arc: 'The meeting opened with a brief agenda review before transitioning into a substantive discussion about project priorities and resource allocation. The middle portion featured active debate among team members about timelines and trade-offs. The conversation concluded with several key decisions and clear action item assignments.',
    summary_sentiment: 'mixed',
    metadata_partial: {
      date: new Date().toISOString().split('T')[0],
      estimated_duration: '45 minutes',
      project_names: ['Q2 Planning'],
    },
  };
}

/**
 * @param {string} transcript
 * @param {object} state — expects state.participants
 * @returns {Promise<{ segment_map, summary: { discussion_arc, sentiment }, metadata: partial }>}
 */
async function contextAgent(transcript, state) {
  const startTime = Date.now();
  const participants = state.participants || [];

  try {
    const userContent = `PARTICIPANTS:\n${JSON.stringify(participants, null, 2)}\n\nTRANSCRIPT:\n${transcript}`;

    const result = await callLLM({
      systemPrompt: SYSTEM_PROMPT,
      userContent,
      agentName: 'ContextAgent',
      demoFallback: () => buildDemoContext(transcript, participants),
    });

    const wordCount = transcript.split(/\s+/).filter(w => w.length > 0).length;

    return {
      segment_map: result.segment_map || [],
      summary: {
        discussion_arc: result.summary_discussion_arc || '',
        sentiment: result.summary_sentiment || 'neutral',
      },
      metadata: {
        date: result.metadata_partial?.date || new Date().toISOString().split('T')[0],
        estimated_duration: result.metadata_partial?.estimated_duration || 'Unknown',
        word_count: wordCount,
        processed_at: new Date().toISOString(),
      },
      agent_trace_entry: {
        agent: 'ContextAgent',
        status: 'success',
        duration_ms: Date.now() - startTime,
        notes: `Identified ${(result.segment_map || []).length} segments, sentiment: ${result.summary_sentiment || 'neutral'}`,
      },
    };
  } catch (err) {
    const fallback = buildDemoContext(transcript, participants);
    const wordCount = transcript.split(/\s+/).filter(w => w.length > 0).length;

    return {
      segment_map: fallback.segment_map,
      summary: {
        discussion_arc: fallback.summary_discussion_arc,
        sentiment: fallback.summary_sentiment,
      },
      metadata: {
        date: fallback.metadata_partial.date,
        estimated_duration: fallback.metadata_partial.estimated_duration,
        word_count: wordCount,
        processed_at: new Date().toISOString(),
      },
      agent_trace_entry: {
        agent: 'ContextAgent',
        status: 'error',
        duration_ms: Date.now() - startTime,
        notes: `Error: ${err.message}. Used fallback context.`,
      },
    };
  }
}

module.exports = { contextAgent };
