/**
 * Shared LLM call utility.
 * Wraps OpenAI API calls with retry, JSON parsing, and demo mode support.
 */

const OpenAI = require('openai');

let client = null;

function getClient() {
  if (!client) {
    client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY || 'demo' });
  }
  return client;
}

/**
 * Call the LLM with a system prompt and user content.
 * @param {object} options
 * @param {string} options.systemPrompt
 * @param {string} options.userContent
 * @param {string} options.agentName - for logging
 * @param {function} [options.demoFallback] - returns mock data when DEMO_MODE=true
 * @param {number} [options.maxRetries=1]
 * @returns {object} Parsed JSON response
 */
async function callLLM({ systemPrompt, userContent, agentName, demoFallback, maxRetries = 1 }) {
  // Demo mode — return mock data without calling the API
  if (process.env.DEMO_MODE === 'true' && typeof demoFallback === 'function') {
    console.log(`[${agentName}] Demo mode — using mock response`);
    // Simulate realistic delay
    await new Promise(r => setTimeout(r, 400 + Math.random() * 800));
    return demoFallback();
  }

  const model = process.env.OPENAI_MODEL || 'gpt-4o';
  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const oai = getClient();
      const response = await oai.chat.completions.create({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent },
        ],
        temperature: 0.2,
        response_format: { type: 'json_object' },
      });

      const raw = response.choices[0]?.message?.content || '';
      const parsed = JSON.parse(cleanJsonResponse(raw));
      return parsed;

    } catch (err) {
      lastError = err;
      console.warn(`[${agentName}] Attempt ${attempt + 1} failed: ${err.message}`);

      if (attempt < maxRetries) {
        // On retry, try a repair prompt
        try {
          const oai = getClient();
          const repairResponse = await oai.chat.completions.create({
            model,
            messages: [
              { role: 'system', content: 'You are a JSON repair specialist. Fix the following text so it is valid JSON. Return ONLY valid JSON, nothing else.' },
              { role: 'user', content: err.message.includes('JSON') ? (lastError.rawContent || 'null') : userContent },
            ],
            temperature: 0,
            response_format: { type: 'json_object' },
          });
          const raw = repairResponse.choices[0]?.message?.content || '';
          return JSON.parse(cleanJsonResponse(raw));
        } catch (repairErr) {
          lastError = repairErr;
          console.warn(`[${agentName}] Repair attempt failed: ${repairErr.message}`);
        }
      }
    }
  }

  throw lastError;
}

/**
 * Strip markdown fences and other non-JSON wrappers from LLM output.
 */
function cleanJsonResponse(raw) {
  let cleaned = raw.trim();
  // Remove markdown code fences
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '');
  }
  return cleaned.trim();
}

module.exports = { callLLM };
