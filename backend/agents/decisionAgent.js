/**
 * Agent 3 — Decision Extraction
 * Writes: key_decisions[]
 * Reads: transcript + participants[] + segment_map
 */

const { callLLM } = require('../services/llm');

const SYSTEM_PROMPT = `You are a decision analyst.

Extract every FINALIZED decision from this meeting. A decision is finalized when it is explicitly agreed upon — not merely suggested or tabled.

For each decision:
- Write it as one active-voice sentence
- Identify the participant IDs who made it (made_by[])
- Explain the rationale based on surrounding context
- Classify impact: high/medium/low
- Quote the exact phrase that confirmed finalization (timestamp_hint)
- Assign ID: dec_001, dec_002, etc.

DO NOT include open questions, deferred items, or suggestions as decisions.

Return a JSON object with a single key "key_decisions" containing an array of Decision objects.
Each Decision: { id, decision, made_by: string[], rationale, impact: "high"|"medium"|"low", timestamp_hint }

No preamble. Valid JSON only.`;

function buildDemoDecisions(participants) {
  const ids = (participants || []).map(p => p.id);
  return [
    {
      id: 'dec_001',
      decision: 'The team will adopt the two-week sprint cycle starting next month.',
      made_by: ids.slice(0, 2),
      rationale: 'The current one-week sprints are causing context-switching overhead and reducing velocity on larger features.',
      impact: 'high',
      timestamp_hint: "Let's go with two-week sprints, everyone agrees?",
    },
    {
      id: 'dec_002',
      decision: 'The mobile app MVP will target iOS first before expanding to Android.',
      made_by: ids.slice(0, 3),
      rationale: 'The majority of the current user base is on iOS and resources are limited for simultaneous development.',
      impact: 'high',
      timestamp_hint: "Agreed, iOS first makes the most sense given our data",
    },
    {
      id: 'dec_003',
      decision: 'The team will use Figma for all design handoffs instead of Sketch.',
      made_by: ids.length > 3 ? [ids[3], ids[0]] : ids.slice(0, 2),
      rationale: 'Figma enables real-time collaboration and reduces version conflicts between designers and developers.',
      impact: 'medium',
      timestamp_hint: "Okay let's standardize on Figma going forward",
    },
  ];
}

/**
 * @param {string} transcript
 * @param {object} state — expects state.participants, state.segment_map
 * @returns {Promise<{ key_decisions: Decision[] }>}
 */
async function decisionAgent(transcript, state) {
  const startTime = Date.now();
  const participants = state.participants || [];
  const segmentMap = state.segment_map || [];

  try {
    const userContent = `PARTICIPANTS:\n${JSON.stringify(participants, null, 2)}\n\nSEGMENT MAP:\n${JSON.stringify(segmentMap, null, 2)}\n\nTRANSCRIPT:\n${transcript}`;

    const result = await callLLM({
      systemPrompt: SYSTEM_PROMPT,
      userContent,
      agentName: 'DecisionAgent',
      demoFallback: () => ({ key_decisions: buildDemoDecisions(participants) }),
    });

    const decisions = Array.isArray(result.key_decisions) ? result.key_decisions : [];

    return {
      key_decisions: decisions,
      agent_trace_entry: {
        agent: 'DecisionAgent',
        status: 'success',
        duration_ms: Date.now() - startTime,
        notes: `Extracted ${decisions.length} finalized decisions`,
      },
    };
  } catch (err) {
    return {
      key_decisions: buildDemoDecisions(participants),
      agent_trace_entry: {
        agent: 'DecisionAgent',
        status: 'error',
        duration_ms: Date.now() - startTime,
        notes: `Error: ${err.message}. Used fallback decisions.`,
      },
    };
  }
}

module.exports = { decisionAgent };
