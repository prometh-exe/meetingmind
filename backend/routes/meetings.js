/**
 * Meeting routes.
 * POST /api/analyze        — analyze transcript (SSE stream for agent trace)
 * POST /api/email-report   — email a meeting report to a user
 * GET  /api/meetings       — list all saved meetings
 * GET  /api/meetings/:id   — get a single meeting report
 * PATCH /api/meetings/:id  — update meeting report fields
 */

const express = require('express');
const router = express.Router();
const { runPipeline } = require('../services/pipeline');
const { saveMeeting, listMeetings, getMeeting, patchMeeting } = require('../services/db');
const { PipelineError } = require('../middleware/errorHandler');
const { sendReport } = require('../services/emailService');

/**
 * POST /api/analyze
 * Body: { transcript: string }
 * Response: SSE stream of agent_trace entries, then final report
 */
router.post('/analyze', async (req, res, next) => {
  try {
    const { transcript } = req.body;

    if (!transcript || typeof transcript !== 'string') {
      throw new PipelineError('Transcript is required and must be a string.', 'INVALID_INPUT', null, 400);
    }

    const wordCount = transcript.split(/\s+/).filter(w => w.length > 0).length;
    if (wordCount < 50) {
      throw new PipelineError(
        `Transcript too short (${wordCount} words). Minimum 50 words required for meaningful analysis.`,
        'TRANSCRIPT_TOO_SHORT',
        null,
        400
      );
    }

    // Set up SSE headers
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    });

    // Stream agent trace updates
    const onTrace = (traceEntry) => {
      res.write(`data: ${JSON.stringify({ type: 'trace', payload: traceEntry })}\n\n`);
    };

    // Run the pipeline
    const report = await runPipeline(transcript, onTrace);

    // Save to database
    const title = report.metadata?.title || 'Meeting Report';
    const saved = saveMeeting(title, report);

    // Send final report
    res.write(`data: ${JSON.stringify({
      type: 'complete',
      payload: { id: saved.id, ...report },
    })}\n\n`);

    res.end();
  } catch (err) {
    // If headers already sent (SSE started), send error as event
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({
        type: 'error',
        payload: { error: err.message, code: err.code || 'PIPELINE_ERROR', agent: err.agent || null },
      })}\n\n`);
      res.end();
    } else {
      next(err);
    }
  }
});

/**
 * GET /api/meetings
 * Returns list of all saved meetings (no report bodies).
 */
router.get('/meetings', (_req, res, next) => {
  try {
    const meetings = listMeetings();
    res.json({ meetings });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/meetings/:id
 * Returns a single meeting with full report.
 */
router.get('/meetings/:id', (req, res, next) => {
  try {
    const meeting = getMeeting(req.params.id);
    if (!meeting) {
      throw new PipelineError('Meeting not found.', 'NOT_FOUND', null, 404);
    }
    res.json(meeting);
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/meetings/:id
 * Partial update to a meeting's report.
 * Body: any fields to merge into the report JSON.
 */
router.patch('/meetings/:id', (req, res, next) => {
  try {
    const patch = req.body;
    if (!patch || typeof patch !== 'object') {
      throw new PipelineError('Patch body must be a JSON object.', 'INVALID_INPUT', null, 400);
    }

    const updated = patchMeeting(req.params.id, patch);
    if (!updated) {
      throw new PipelineError('Meeting not found.', 'NOT_FOUND', null, 404);
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/email-report
 * Body: { email: string, report: Object }
 * Sends the meeting report as a styled HTML email.
 */
router.post('/email-report', async (req, res, next) => {
  try {
    const { email, report } = req.body;

    if (!email || typeof email !== 'string' || !email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      throw new PipelineError('A valid email address is required.', 'INVALID_EMAIL', null, 400);
    }
    if (!report || typeof report !== 'object') {
      throw new PipelineError('Report data is required.', 'INVALID_REPORT', null, 400);
    }

    const result = await sendReport(email, report);

    res.json({
      success: true,
      messageId: result.messageId,
      previewUrl: result.previewUrl || null,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
