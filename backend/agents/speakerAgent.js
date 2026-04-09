/**
 * Agent 1 — Speaker Identification
 * Writes: participants[]
 * Reads: raw transcript only
 */

const { callLLM } = require('../services/llm');

const SYSTEM_PROMPT = `You are a speaker diarization and identity resolution specialist.

Your sole task: identify every person in this transcript, resolve all aliases and pronouns to a single canonical identity per person, infer each person's role from contextual evidence, and compute how much of the conversation each person owned by word count.

RULES:
- speaking_weight values must sum exactly to 100
- Two people are the same only when you are certain — be conservative
- If alias resolution is ambiguous, keep them separate and note it
- Role must be inferred from evidence in the transcript, not assumed
- Return a valid JSON object with a single key "participants" containing an array of Participant objects
- Each participant must have: id (slug like "sarah_chen"), display_name, aliases (array), role, speaking_weight (number 0-100)
- No preamble, no explanation, no markdown fences`;

function buildDemoParticipants(transcript) {
  // Detect speaker labels from transcript for realistic demo
  const speakerRegex = /^(?:\[?\s*)?([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)\s*[:\]]/gm;
  const speakers = new Map();
  let match;
  while ((match = speakerRegex.exec(transcript)) !== null) {
    const name = match[1].trim();
    speakers.set(name, (speakers.get(name) || 0) + 1);
  }

  if (speakers.size === 0) {
    return [
      { id: 'speaker_1', display_name: 'Speaker 1', aliases: [], role: 'Participant', speaking_weight: 50 },
      { id: 'speaker_2', display_name: 'Speaker 2', aliases: [], role: 'Participant', speaking_weight: 50 },
    ];
  }

  const total = Array.from(speakers.values()).reduce((a, b) => a + b, 0);
  const roles = ['Project Lead', 'Engineering Manager', 'Product Manager', 'Designer', 'Developer', 'QA Lead', 'Data Analyst', 'Marketing Lead'];
  let roleIdx = 0;
  let weightSum = 0;
  const participants = [];

  const entries = Array.from(speakers.entries());
  entries.forEach(([name, count], idx) => {
    const slug = name.toLowerCase().replace(/\s+/g, '_');
    let weight = Math.round((count / total) * 100);
    if (idx === entries.length - 1) {
      weight = 100 - weightSum; // ensure sum = 100
    }
    weightSum += weight;
    participants.push({
      id: slug,
      display_name: name,
      aliases: [],
      role: roles[roleIdx % roles.length],
      speaking_weight: weight,
    });
    roleIdx++;
  });

  return participants;
}

/**
 * @param {string} transcript
 * @param {object} state — unused by this agent
 * @returns {Promise<{ participants: Participant[] }>}
 */
async function speakerAgent(transcript, _state) {
  const startTime = Date.now();
  try {
    const result = await callLLM({
      systemPrompt: SYSTEM_PROMPT,
      userContent: transcript,
      agentName: 'SpeakerAgent',
      demoFallback: () => ({ participants: buildDemoParticipants(transcript) }),
    });

    const participants = Array.isArray(result.participants) ? result.participants : [];

    // Validate speaking_weight sums to 100
    const totalWeight = participants.reduce((sum, p) => sum + (p.speaking_weight || 0), 0);
    if (totalWeight !== 100 && participants.length > 0) {
      const diff = 100 - totalWeight;
      participants[0].speaking_weight += diff;
    }

    return {
      participants,
      agent_trace_entry: {
        agent: 'SpeakerAgent',
        status: 'success',
        duration_ms: Date.now() - startTime,
        notes: `Identified ${participants.length} participants`,
      },
    };
  } catch (err) {
    return {
      participants: buildDemoParticipants(transcript),
      agent_trace_entry: {
        agent: 'SpeakerAgent',
        status: 'error',
        duration_ms: Date.now() - startTime,
        notes: `Error: ${err.message}. Used fallback speaker detection.`,
      },
    };
  }
}

module.exports = { speakerAgent };
