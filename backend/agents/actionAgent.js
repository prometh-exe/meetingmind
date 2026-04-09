/**
 * Agent 4 — Action Extraction
 * Writes: action_items[] (partial — task, source_quote, tags only; no owner/priority)
 * Reads: transcript + participants[] + segment_map + key_decisions[]
 */

const { callLLM } = require('../services/llm');

const SYSTEM_PROMPT = `You are a task extraction specialist.

Extract every action item from this transcript — explicit and implicit.
For each task:
- Rewrite it as a specific, verb-first sentence of at least 10 words
- Extract the verbatim source_quote from the transcript
- Assign 2–4 relevant topic tags
- Assign ID: ai_001, ai_002, etc.
- Set owner_id: null and priority: null (assigned by later agents)
- Set owner_display: "" and collaborators: [] and deadline: "" and deadline_confidence: "none"
- Set status: "open"

If a task is vague, use surrounding context to make it concrete and specific. Do not skip implicit tasks.

Return a JSON object with a single key "action_items" containing an array of ActionItem objects.
Each ActionItem: { id, task, owner_id: null, owner_display: "", collaborators: [], priority: null, deadline: "", deadline_confidence: "none", source_quote, status: "open", tags: string[] }

No preamble. Valid JSON only.`;

function buildDemoActionItems(participants) {
  const ids = (participants || []).map(p => p.id);
  const names = (participants || []).map(p => p.display_name);

  return [
    {
      id: 'ai_001',
      task: 'Prepare a detailed project timeline for the Q2 mobile app development with milestone dates and resource requirements.',
      owner_id: null,
      owner_display: '',
      collaborators: [],
      priority: null,
      deadline: '',
      deadline_confidence: 'none',
      source_quote: `${names[0] || 'Speaker'}: We need someone to put together a detailed timeline for the mobile project`,
      status: 'open',
      tags: ['planning', 'timeline', 'mobile-app'],
    },
    {
      id: 'ai_002',
      task: 'Schedule a meeting with the legal team to review vendor contract terms and compliance requirements before signing.',
      owner_id: null,
      owner_display: '',
      collaborators: [],
      priority: null,
      deadline: '',
      deadline_confidence: 'none',
      source_quote: `${names[1] || 'Speaker'}: Someone needs to follow up with legal about those contract terms`,
      status: 'open',
      tags: ['legal', 'contracts', 'compliance'],
    },
    {
      id: 'ai_003',
      task: 'Create a comprehensive comparison document evaluating the three proposed analytics platforms with pricing and feature analysis.',
      owner_id: null,
      owner_display: '',
      collaborators: [],
      priority: null,
      deadline: '',
      deadline_confidence: 'none',
      source_quote: `${names[2] || 'Speaker'}: I'll put together a comparison of the analytics options we discussed`,
      status: 'open',
      tags: ['analytics', 'evaluation', 'research'],
    },
    {
      id: 'ai_004',
      task: 'Draft and circulate the updated design system documentation to all frontend developers for review and feedback.',
      owner_id: null,
      owner_display: '',
      collaborators: [],
      priority: null,
      deadline: '',
      deadline_confidence: 'none',
      source_quote: `${names[3] || 'Speaker'}: The design system docs need to be updated and shared with the frontend team`,
      status: 'open',
      tags: ['design', 'documentation', 'frontend'],
    },
    {
      id: 'ai_005',
      task: 'Set up the staging environment infrastructure on AWS with CI/CD pipeline integration for the new microservice deployment.',
      owner_id: null,
      owner_display: '',
      collaborators: [],
      priority: null,
      deadline: '',
      deadline_confidence: 'none',
      source_quote: `${names[0] || 'Speaker'}: We need the staging environment ready before we can start integration testing`,
      status: 'open',
      tags: ['infrastructure', 'devops', 'staging'],
    },
  ];
}

/**
 * @param {string} transcript
 * @param {object} state — expects state.participants, state.segment_map, state.key_decisions
 * @returns {Promise<{ action_items: ActionItem[] }>}
 */
async function actionAgent(transcript, state) {
  const startTime = Date.now();
  const participants = state.participants || [];
  const segmentMap = state.segment_map || [];
  const decisions = state.key_decisions || [];

  try {
    const userContent = `PARTICIPANTS:\n${JSON.stringify(participants, null, 2)}\n\nSEGMENT MAP:\n${JSON.stringify(segmentMap, null, 2)}\n\nKEY DECISIONS:\n${JSON.stringify(decisions, null, 2)}\n\nTRANSCRIPT:\n${transcript}`;

    const result = await callLLM({
      systemPrompt: SYSTEM_PROMPT,
      userContent,
      agentName: 'ActionAgent',
      demoFallback: () => ({ action_items: buildDemoActionItems(participants) }),
    });

    const items = Array.isArray(result.action_items) ? result.action_items : [];

    return {
      action_items: items,
      agent_trace_entry: {
        agent: 'ActionAgent',
        status: 'success',
        duration_ms: Date.now() - startTime,
        notes: `Extracted ${items.length} action items`,
      },
    };
  } catch (err) {
    return {
      action_items: buildDemoActionItems(participants),
      agent_trace_entry: {
        agent: 'ActionAgent',
        status: 'error',
        duration_ms: Date.now() - startTime,
        notes: `Error: ${err.message}. Used fallback action items.`,
      },
    };
  }
}

module.exports = { actionAgent };
