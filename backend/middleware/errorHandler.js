/**
 * Centralized error handler middleware.
 * All API errors return: { error: string, code: string, agent: string | null }
 */

class PipelineError extends Error {
  constructor(message, code, agent = null, statusCode = 500) {
    super(message);
    this.name = 'PipelineError';
    this.code = code;
    this.agent = agent;
    this.statusCode = statusCode;
  }
}

function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_ERROR';
  const agent = err.agent || null;

  if (process.env.NODE_ENV !== 'test') {
    console.error(`[ERROR] ${code}${agent ? ` (agent: ${agent})` : ''}: ${err.message}`);
    if (statusCode === 500) {
      console.error(err.stack);
    }
  }

  res.status(statusCode).json({
    error: err.message || 'An unexpected error occurred',
    code,
    agent,
  });
}

module.exports = { errorHandler, PipelineError };
