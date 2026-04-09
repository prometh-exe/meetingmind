/**
 * Pipeline Orchestrator
 * Runs 8 agents sequentially (A5 ∥ A6 in parallel).
 * Streams agent_trace entries via SSE callback.
 * 90-second total timeout — returns partial report if exceeded.
 */

const { speakerAgent } = require('../agents/speakerAgent');
const { contextAgent } = require('../agents/contextAgent');
const { decisionAgent } = require('../agents/decisionAgent');
const { actionAgent } = require('../agents/actionAgent');
const { ownershipAgent } = require('../agents/ownershipAgent');
const { priorityAgent } = require('../agents/priorityAgent');
const { summaryAgent } = require('../agents/summaryAgent');
const { validationAgent } = require('../agents/validationAgent');

const PIPELINE_TIMEOUT_MS = 90_000;

/**
 * Merge an agent's result into the accumulated state.
 * Each agent writes only to its designated fields.
 * The agent_trace_entry is extracted and collected separately.
 *
 * @param {object} state - accumulated pipeline state
 * @param {object} agentResult - result from an agent
 * @returns {{ state: object, traceEntry: object }}
 */
function mergeAgentResult(state, agentResult) {
  const { agent_trace_entry, ...fields } = agentResult;
  return {
    state: { ...state, ...fields },
    traceEntry: agent_trace_entry,
  };
}

/**
 * Merge ownership (A5) and priority (A6) results into a unified action_items[].
 * A5 writes: owner_id, owner_display, collaborators
 * A6 writes: priority, deadline, deadline_confidence
 */
function mergeParallelResults(state, ownershipResult, priorityResult) {
  const ownershipItems = ownershipResult.action_items_ownership || [];
  const priorityItems = priorityResult.action_items_priority || [];
  const risks = priorityResult.risks_and_blockers || [];

  // Build lookup maps by action item ID
  const ownerMap = new Map(ownershipItems.map(item => [item.id, item]));
  const priorityMap = new Map(priorityItems.map(item => [item.id, item]));

  // Start from the original action_items and merge both
  const baseItems = state.action_items || [];
  const mergedItems = baseItems.map(item => {
    const ownData = ownerMap.get(item.id) || {};
    const priData = priorityMap.get(item.id) || {};
    return {
      ...item,
      owner_id: ownData.owner_id ?? item.owner_id,
      owner_display: ownData.owner_display ?? item.owner_display ?? '',
      collaborators: ownData.collaborators ?? item.collaborators ?? [],
      priority: priData.priority ?? item.priority,
      deadline: priData.deadline ?? item.deadline ?? 'TBD',
      deadline_confidence: priData.deadline_confidence ?? item.deadline_confidence ?? 'none',
    };
  });

  return {
    ...state,
    action_items: mergedItems,
    risks_and_blockers: risks,
  };
}

/**
 * Run the full 8-agent pipeline.
 *
 * @param {string} transcript - raw meeting transcript
 * @param {function} [onTrace] - callback(traceEntry) for SSE streaming
 * @returns {Promise<object>} - MeetingIntelligenceReport
 */
async function runPipeline(transcript, onTrace = () => {}) {
  const pipelineStart = Date.now();
  let state = {};
  const agentTrace = [];
  let timedOut = false;

  function checkTimeout() {
    if (Date.now() - pipelineStart > PIPELINE_TIMEOUT_MS) {
      timedOut = true;
      throw new Error('Pipeline timeout exceeded (90s)');
    }
  }

  function recordTrace(entry) {
    if (entry) {
      agentTrace.push(entry);
      onTrace(entry);
    }
  }

  try {
    // --- Agent 1: Speaker Identification ---
    checkTimeout();
    onTrace({ agent: 'SpeakerAgent', status: 'running', duration_ms: 0, notes: 'Identifying speakers...' });
    const speakerResult = await speakerAgent(transcript, state);
    const s1 = mergeAgentResult(state, speakerResult);
    state = s1.state;
    recordTrace(s1.traceEntry);

    // --- Agent 2: Context & Structure ---
    checkTimeout();
    onTrace({ agent: 'ContextAgent', status: 'running', duration_ms: 0, notes: 'Analyzing structure...' });
    const contextResult = await contextAgent(transcript, state);
    const s2 = mergeAgentResult(state, contextResult);
    state = s2.state;
    recordTrace(s2.traceEntry);

    // --- Agent 3: Decision Extraction ---
    checkTimeout();
    onTrace({ agent: 'DecisionAgent', status: 'running', duration_ms: 0, notes: 'Extracting decisions...' });
    const decisionResult = await decisionAgent(transcript, state);
    const s3 = mergeAgentResult(state, decisionResult);
    state = s3.state;
    recordTrace(s3.traceEntry);

    // --- Agent 4: Action Extraction ---
    checkTimeout();
    onTrace({ agent: 'ActionAgent', status: 'running', duration_ms: 0, notes: 'Extracting action items...' });
    const actionResult = await actionAgent(transcript, state);
    const s4 = mergeAgentResult(state, actionResult);
    state = s4.state;
    recordTrace(s4.traceEntry);

    // --- Agents 5 & 6: Ownership + Priority (PARALLEL) ---
    checkTimeout();
    onTrace({ agent: 'OwnershipAgent', status: 'running', duration_ms: 0, notes: 'Assigning owners...' });
    onTrace({ agent: 'PriorityAgent', status: 'running', duration_ms: 0, notes: 'Setting priorities...' });

    const [ownershipResult, priorityResult] = await Promise.all([
      ownershipAgent(transcript, state),
      priorityAgent(transcript, state),
    ]);

    recordTrace(ownershipResult.agent_trace_entry);
    recordTrace(priorityResult.agent_trace_entry);

    // Merge parallel results
    state = mergeParallelResults(state, ownershipResult, priorityResult);

    // --- Agent 7: Summarization & Insights ---
    checkTimeout();
    onTrace({ agent: 'SummaryAgent', status: 'running', duration_ms: 0, notes: 'Generating summary...' });
    const summaryResult = await summaryAgent(transcript, state);
    const s7 = mergeAgentResult(state, summaryResult);
    state = s7.state;
    recordTrace(s7.traceEntry);

    // Apply summary agent's output to correct fields
    if (state.summary_executive) {
      state.summary = {
        ...(state.summary || {}),
        executive: state.summary_executive,
      };
      delete state.summary_executive;
    }
    if (state.metadata_title) {
      state.metadata = {
        ...(state.metadata || {}),
        title: state.metadata_title,
      };
      delete state.metadata_title;
    }

    // --- Agent 8: Validation & Quality Gate ---
    checkTimeout();
    onTrace({ agent: 'ValidationAgent', status: 'running', duration_ms: 0, notes: 'Validating report...' });
    const validationResult = await validationAgent(transcript, state);
    const s8 = mergeAgentResult(state, validationResult);
    state = s8.state;
    recordTrace(s8.traceEntry);

  } catch (err) {
    if (timedOut) {
      agentTrace.push({
        agent: 'Pipeline',
        status: 'error',
        duration_ms: Date.now() - pipelineStart,
        notes: `Pipeline timed out after ${PIPELINE_TIMEOUT_MS}ms. Returning partial report.`,
      });
    } else {
      agentTrace.push({
        agent: 'Pipeline',
        status: 'error',
        duration_ms: Date.now() - pipelineStart,
        notes: `Pipeline error: ${err.message}`,
      });
    }
  }

  // Remove internal fields not in the final schema
  delete state.segment_map;
  delete state.action_items_ownership;
  delete state.action_items_priority;
  delete state.agent_trace_entry;

  // Assemble final report
  const report = {
    metadata: state.metadata || { title: 'Meeting Report', date: '', estimated_duration: '', word_count: 0, processed_at: new Date().toISOString() },
    participants: state.participants || [],
    summary: state.summary || { executive: '', discussion_arc: '', sentiment: 'neutral' },
    key_decisions: state.key_decisions || [],
    action_items: state.action_items || [],
    speaker_insights: state.speaker_insights || [],
    risks_and_blockers: state.risks_and_blockers || [],
    follow_up_topics: state.follow_up_topics || [],
    agent_trace: agentTrace,
  };

  return report;
}

module.exports = { runPipeline };
