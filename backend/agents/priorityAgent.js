/**
 * Agent 6 — Priority & Deadline (runs parallel with Agent 5)
 * Writes: action_items[].priority, .deadline, .deadline_confidence, risks_and_blockers[]
 * Reads: transcript + action_items[] (from A4) + key_decisions[]
 */

const { callLLM } = require('../services/llm');

const SYSTEM_PROMPT = `You are a project risk and prioritization analyst.

For each action item:
- Assign priority: critical/high/medium/low based on blocking relationships, stakeholder visibility, and stated urgency
- Extract deadline from the source_quote or surrounding context
- Set deadline_confidence: explicit/inferred/none

Then identify risks and blockers across the full action item set:
- Action items without clear owners
- Decisions with no follow-through task
- Dependencies that could stall progress
- Unrealistic timelines

For each risk: describe it clearly, rate severity (critical/high/medium/low), suggest a concrete mitigation step, assign owner_id if applicable (null otherwise). Assign ID: risk_001, risk_002, etc.

Return JSON with two keys:
{
  "action_items_updated": [same action items with priority, deadline, deadline_confidence populated],
  "risks_and_blockers": [{ id, description, severity, owner_id, mitigation_suggested }]
}

No preamble. Valid JSON only.`;

function buildDemoPriority(actionItems) {
  const priorities = ['critical', 'high', 'medium', 'medium', 'low'];
  const deadlines = [
    { deadline: 'By end of this week', deadline_confidence: 'explicit' },
    { deadline: 'Before the next sprint planning', deadline_confidence: 'inferred' },
    { deadline: 'By May 15th launch date', deadline_confidence: 'explicit' },
    { deadline: 'Next two weeks', deadline_confidence: 'inferred' },
    { deadline: 'TBD', deadline_confidence: 'none' },
  ];

  const updated = actionItems.map((item, idx) => ({
    ...item,
    priority: priorities[idx % priorities.length],
    deadline: deadlines[idx % deadlines.length].deadline,
    deadline_confidence: deadlines[idx % deadlines.length].deadline_confidence,
  }));

  const risks = [
    {
      id: 'risk_001',
      description: 'The staging environment setup has no clear owner and could delay integration testing.',
      severity: 'high',
      owner_id: null,
      mitigation_suggested: 'Assign the infrastructure task to a specific team member by end of day and create a shared checklist for the setup.',
    },
    {
      id: 'risk_002',
      description: 'Legal contract review has an implicit deadline before launch but no explicit date, risking timeline slippage.',
      severity: 'medium',
      owner_id: null,
      mitigation_suggested: 'Set a hard deadline for the legal review and escalate to management if the legal team cannot commit by that date.',
    },
  ];

  return { action_items_updated: updated, risks_and_blockers: risks };
}

/**
 * @param {string} transcript
 * @param {object} state — expects state.action_items, state.key_decisions
 * @returns {Promise<{ action_items_priority: ActionItem[], risks_and_blockers: Risk[] }>}
 */
async function priorityAgent(transcript, state) {
  const startTime = Date.now();
  const actionItems = state.action_items || [];
  const decisions = state.key_decisions || [];

  try {
    const userContent = `ACTION ITEMS:\n${JSON.stringify(actionItems, null, 2)}\n\nKEY DECISIONS:\n${JSON.stringify(decisions, null, 2)}\n\nTRANSCRIPT:\n${transcript}`;

    const result = await callLLM({
      systemPrompt: SYSTEM_PROMPT,
      userContent,
      agentName: 'PriorityAgent',
      demoFallback: () => buildDemoPriority(actionItems),
    });

    const updatedItems = Array.isArray(result.action_items_updated)
      ? result.action_items_updated
      : buildDemoPriority(actionItems).action_items_updated;

    const risks = Array.isArray(result.risks_and_blockers)
      ? result.risks_and_blockers
      : [];

    const criticalCount = updatedItems.filter(i => i.priority === 'critical').length;

    return {
      action_items_priority: updatedItems,
      risks_and_blockers: risks,
      agent_trace_entry: {
        agent: 'PriorityAgent',
        status: 'success',
        duration_ms: Date.now() - startTime,
        notes: `Prioritized ${updatedItems.length} items (${criticalCount} critical). Identified ${risks.length} risks.`,
      },
    };
  } catch (err) {
    const fallback = buildDemoPriority(actionItems);
    return {
      action_items_priority: fallback.action_items_updated,
      risks_and_blockers: fallback.risks_and_blockers,
      agent_trace_entry: {
        agent: 'PriorityAgent',
        status: 'error',
        duration_ms: Date.now() - startTime,
        notes: `Error: ${err.message}. Used fallback priorities and risks.`,
      },
    };
  }
}

module.exports = { priorityAgent };
