/**
 * Agent 8 — Validation & Quality Gate
 * Writes: final agent_trace[], may correct any prior field
 * Reads: complete assembled report
 *
 * Removal rules: remove and log to trace:
 *   - Action items with task < 10 words
 *   - Duplicate action items (same intent, same owner)
 *   - Decisions with no timestamp_hint
 *   - Action items with priority: null or owner_id: null after merge
 *
 * Correction rules: fix in place, log to trace:
 *   - Capitalize and punctuate all task strings
 *   - Ensure all IDs are properly slug-formatted and unique
 *   - Deduplicate follow_up_topics[]
 *   - Verify speaking_weight values sum to 100; normalize if off by ≤2
 *   - Ensure all participant IDs referenced in action items exist in participants[]
 */

/**
 * @param {string} _transcript — unused
 * @param {object} state — complete assembled report
 * @returns {Promise<{ validated report fields, agent_trace_entry }>}
 */
async function validationAgent(_transcript, state) {
  const startTime = Date.now();
  const corrections = [];
  const removals = [];

  // Deep clone state fields to avoid mutation
  let participants = JSON.parse(JSON.stringify(state.participants || []));
  let actionItems = JSON.parse(JSON.stringify(state.action_items || []));
  let decisions = JSON.parse(JSON.stringify(state.key_decisions || []));
  let followUpTopics = [...(state.follow_up_topics || [])];
  let speakerInsights = JSON.parse(JSON.stringify(state.speaker_insights || []));
  let risks = JSON.parse(JSON.stringify(state.risks_and_blockers || []));

  const participantIds = new Set(participants.map(p => p.id));

  // --- VALIDATION: speaking_weight sum ---
  const weightSum = participants.reduce((sum, p) => sum + (p.speaking_weight || 0), 0);
  if (weightSum !== 100 && participants.length > 0) {
    const diff = 100 - weightSum;
    if (Math.abs(diff) <= 2) {
      participants[0].speaking_weight += diff;
      corrections.push(`Normalized speaking_weight sum from ${weightSum} to 100 (adjusted ${participants[0].display_name} by ${diff})`);
    } else {
      // Re-normalize proportionally
      const factor = 100 / weightSum;
      let newSum = 0;
      participants.forEach((p, i) => {
        if (i < participants.length - 1) {
          p.speaking_weight = Math.round(p.speaking_weight * factor);
          newSum += p.speaking_weight;
        } else {
          p.speaking_weight = 100 - newSum;
        }
      });
      corrections.push(`Re-normalized speaking_weight from sum ${weightSum} to 100`);
    }
  }

  // --- VALIDATION: Action items ---
  const originalActionCount = actionItems.length;

  // Remove items with task < 10 words
  actionItems = actionItems.filter(item => {
    const wordCount = (item.task || '').split(/\s+/).filter(w => w.length > 0).length;
    if (wordCount < 10) {
      removals.push(`Removed action item ${item.id}: task too short (${wordCount} words)`);
      return false;
    }
    return true;
  });

  // Remove items with null priority or null owner_id after merge
  actionItems = actionItems.filter(item => {
    if (item.priority === null || item.priority === undefined) {
      removals.push(`Removed action item ${item.id}: missing priority after pipeline merge`);
      return false;
    }
    if (item.owner_id === null || item.owner_id === undefined) {
      removals.push(`Removed action item ${item.id}: missing owner after pipeline merge`);
      return false;
    }
    return true;
  });

  // Deduplicate by task similarity (simple check: same first 5 words + same owner)
  const seen = new Set();
  actionItems = actionItems.filter(item => {
    const key = (item.task || '').split(/\s+/).slice(0, 5).join(' ').toLowerCase() + '|' + item.owner_id;
    if (seen.has(key)) {
      removals.push(`Removed duplicate action item ${item.id}`);
      return false;
    }
    seen.add(key);
    return true;
  });

  // Capitalize and punctuate task strings
  actionItems.forEach(item => {
    if (item.task && item.task.length > 0) {
      const original = item.task;
      // Capitalize first letter
      item.task = item.task.charAt(0).toUpperCase() + item.task.slice(1);
      // Ensure ends with period
      if (!/[.!?]$/.test(item.task)) {
        item.task += '.';
      }
      if (item.task !== original) {
        corrections.push(`Formatted task text for ${item.id}`);
      }
    }
  });

  // Ensure participant IDs in action items exist
  actionItems.forEach(item => {
    if (item.owner_id && item.owner_id !== 'unassigned' && !participantIds.has(item.owner_id)) {
      corrections.push(`Action item ${item.id} references unknown participant "${item.owner_id}" — setting to unassigned`);
      item.owner_id = 'unassigned';
      item.owner_display = 'Unassigned';
    }
    if (item.collaborators) {
      item.collaborators = item.collaborators.filter(cId => {
        if (!participantIds.has(cId)) {
          corrections.push(`Removed unknown collaborator "${cId}" from ${item.id}`);
          return false;
        }
        return true;
      });
    }
  });

  // Ensure unique IDs on action items
  const usedIds = new Set();
  actionItems.forEach((item, idx) => {
    if (!item.id || usedIds.has(item.id)) {
      const newId = `ai_${String(idx + 1).padStart(3, '0')}`;
      corrections.push(`Re-assigned ID for action item: ${item.id || '(none)'} → ${newId}`);
      item.id = newId;
    }
    usedIds.add(item.id);
  });

  // --- VALIDATION: Decisions ---
  const originalDecisionCount = decisions.length;
  decisions = decisions.filter(dec => {
    if (!dec.timestamp_hint || dec.timestamp_hint.trim() === '') {
      removals.push(`Removed decision ${dec.id}: no timestamp_hint`);
      return false;
    }
    return true;
  });

  // Ensure unique decision IDs
  const usedDecIds = new Set();
  decisions.forEach((dec, idx) => {
    if (!dec.id || usedDecIds.has(dec.id)) {
      const newId = `dec_${String(idx + 1).padStart(3, '0')}`;
      corrections.push(`Re-assigned ID for decision: ${dec.id || '(none)'} → ${newId}`);
      dec.id = newId;
    }
    usedDecIds.add(dec.id);
  });

  // --- VALIDATION: follow_up_topics deduplication ---
  const uniqueTopics = [...new Set(followUpTopics.map(t => t.trim()))];
  if (uniqueTopics.length < followUpTopics.length) {
    corrections.push(`Deduplicated follow_up_topics from ${followUpTopics.length} to ${uniqueTopics.length}`);
    followUpTopics = uniqueTopics;
  }

  // --- VALIDATION: risk IDs ---
  const usedRiskIds = new Set();
  risks.forEach((risk, idx) => {
    if (!risk.id || usedRiskIds.has(risk.id)) {
      const newId = `risk_${String(idx + 1).padStart(3, '0')}`;
      risk.id = newId;
    }
    usedRiskIds.add(risk.id);
  });

  // --- Check critical fields ---
  const missing = [];
  if (!state.summary?.executive && !state.summary_executive) missing.push('summary.executive');
  if (participants.length === 0) missing.push('participants[]');
  if (actionItems.length === 0 && originalActionCount > 0) missing.push('action_items[] (all removed by validation)');

  const status = missing.length > 0 ? 'warning' : removals.length > 0 ? 'warning' : 'success';

  const allNotes = [
    ...corrections.map(c => `[CORRECTED] ${c}`),
    ...removals.map(r => `[REMOVED] ${r}`),
    ...missing.map(m => `[MISSING] ${m}`),
  ];

  return {
    participants,
    action_items: actionItems,
    key_decisions: decisions,
    follow_up_topics: followUpTopics,
    speaker_insights: speakerInsights,
    risks_and_blockers: risks,
    agent_trace_entry: {
      agent: 'ValidationAgent',
      status,
      duration_ms: Date.now() - startTime,
      notes: allNotes.length > 0
        ? `${corrections.length} corrections, ${removals.length} removals. ${allNotes.join(' | ')}`
        : 'All validations passed — no corrections needed.',
    },
  };
}

module.exports = { validationAgent };
