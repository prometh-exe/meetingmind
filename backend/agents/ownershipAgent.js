/**
 * Agent 5 — Ownership Assignment (runs parallel with Agent 6)
 * Writes: action_items[].owner_id, .owner_display, .collaborators[]
 * Reads: transcript + participants[] + action_items[] (from A4)
 */

const { callLLM } = require('../services/llm');

const SYSTEM_PROMPT = `You are a responsibility attribution specialist.

For each action item, determine the owner using these rules in order:
1. Explicit verbal commitment in or near the source_quote
2. Direct assignment with the assignee's acceptance
3. Role-based inference from the participant registry
4. The person who raised the issue

If genuinely ambiguous after all four rules, set owner_id: "unassigned" and explain why in a note (returned separately for agent_trace).

Also identify collaborators: other participants mentioned in relation to the task who are not the primary owner.

Input: participant registry + action_items array (with null owner fields)
Output: a JSON object with two keys:
{
  "action_items": [same action items with owner_id, owner_display, and collaborators[] populated],
  "unassigned_notes": [{ "action_item_id": string, "reason": string }]
}

Return ONLY valid JSON. No preamble.`;

function buildDemoOwnership(actionItems, participants) {
  const pList = participants || [];

  return actionItems.map((item, idx) => {
    const owner = pList[idx % pList.length] || { id: 'unassigned', display_name: 'Unassigned' };
    const collabs = pList
      .filter(p => p.id !== owner.id)
      .slice(0, Math.min(2, Math.floor(Math.random() * 3)))
      .map(p => p.id);

    return {
      ...item,
      owner_id: owner.id,
      owner_display: owner.display_name,
      collaborators: collabs,
    };
  });
}

/**
 * @param {string} transcript
 * @param {object} state — expects state.participants, state.action_items
 * @returns {Promise<{ action_items: ActionItem[] (with ownership) }>}
 */
async function ownershipAgent(transcript, state) {
  const startTime = Date.now();
  const participants = state.participants || [];
  const actionItems = state.action_items || [];

  try {
    const userContent = `PARTICIPANTS:\n${JSON.stringify(participants, null, 2)}\n\nACTION ITEMS:\n${JSON.stringify(actionItems, null, 2)}\n\nTRANSCRIPT:\n${transcript}`;

    const result = await callLLM({
      systemPrompt: SYSTEM_PROMPT,
      userContent,
      agentName: 'OwnershipAgent',
      demoFallback: () => ({
        action_items: buildDemoOwnership(actionItems, participants),
        unassigned_notes: [],
      }),
    });

    const updatedItems = Array.isArray(result.action_items)
      ? result.action_items
      : buildDemoOwnership(actionItems, participants);

    const unassignedCount = updatedItems.filter(i => i.owner_id === 'unassigned').length;
    const notes = (result.unassigned_notes || []).map(n => `${n.action_item_id}: ${n.reason}`).join('; ');

    return {
      action_items_ownership: updatedItems,
      agent_trace_entry: {
        agent: 'OwnershipAgent',
        status: unassignedCount > 0 ? 'warning' : 'success',
        duration_ms: Date.now() - startTime,
        notes: `Assigned ${updatedItems.length - unassignedCount}/${updatedItems.length} owners. ${notes ? 'Unassigned: ' + notes : ''}`.trim(),
      },
    };
  } catch (err) {
    return {
      action_items_ownership: buildDemoOwnership(actionItems, participants),
      agent_trace_entry: {
        agent: 'OwnershipAgent',
        status: 'error',
        duration_ms: Date.now() - startTime,
        notes: `Error: ${err.message}. Used fallback ownership.`,
      },
    };
  }
}

module.exports = { ownershipAgent };
