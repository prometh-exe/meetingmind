/**
 * Email service — sends meeting reports via email using Nodemailer.
 *
 * For production: set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS in .env
 * For demo/development: uses Ethereal (free test SMTP) automatically.
 */

const nodemailer = require('nodemailer');

let _transporter = null;

/**
 * Get or create a Nodemailer transporter.
 * In production: uses real SMTP credentials from env.
 * In development: creates an Ethereal test account.
 */
async function getTransporter() {
  if (_transporter) return _transporter;

  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    // Production SMTP
    _transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    console.log('  ✦ Email: Using production SMTP');
  } else {
    // Development: Ethereal test account
    const testAccount = await nodemailer.createTestAccount();
    _transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.log('  ✦ Email: Using Ethereal test account');
    console.log(`    Test inbox → https://ethereal.email/login`);
    console.log(`    User: ${testAccount.user}`);
  }

  return _transporter;
}

/**
 * Build a clean HTML email from a meeting report.
 */
function buildEmailHTML(report) {
  const meta = report.metadata || {};
  const summary = report.summary || {};
  const participants = report.participants || [];
  const decisions = report.key_decisions || [];
  const actions = report.action_items || [];
  const risks = report.risks_and_blockers || [];
  const followUp = report.follow_up_topics || [];

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #2B1F0E; background: #f5f0e6; margin: 0; padding: 20px; }
    .container { max-width: 640px; margin: 0 auto; background: #EDE8DC; border-radius: 12px; overflow: hidden; }
    .header { background: #C84B1A; padding: 28px 32px; }
    .header h1 { color: #EDE8DC; font-size: 24px; margin: 0 0 6px; font-weight: 700; }
    .header p { color: rgba(237,232,220,0.65); font-size: 12px; margin: 0; }
    .body { padding: 28px 32px; }
    h2 { font-size: 16px; color: #C84B1A; margin: 24px 0 12px; border-bottom: 1px solid rgba(43,31,14,0.1); padding-bottom: 6px; }
    h2:first-of-type { margin-top: 0; }
    p { font-size: 14px; line-height: 1.7; color: #2B1F0E; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin: 8px 0; }
    th { text-align: left; background: rgba(200,75,26,0.08); padding: 8px 10px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #6b5c4e; }
    td { padding: 8px 10px; border-bottom: 1px solid rgba(43,31,14,0.06); }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 6px; font-size: 11px; font-weight: 600; }
    .badge-critical { background: #fde8e8; color: #9b2c2c; }
    .badge-high { background: #fef3cd; color: #92400e; }
    .badge-medium { background: #e8f5e9; color: #2e7d32; }
    .badge-low { background: #f0f0f0; color: #666; }
    .risk { padding: 10px 14px; border-left: 3px solid #C84B1A; background: rgba(200,75,26,0.04); border-radius: 0 8px 8px 0; margin: 8px 0; }
    .footer { padding: 16px 32px; text-align: center; font-size: 11px; color: rgba(43,31,14,0.35); border-top: 1px solid rgba(43,31,14,0.08); }
    ul { padding-left: 20px; }
    li { font-size: 13px; line-height: 1.8; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📋 ${meta.title || 'Meeting Report'}</h1>
      <p>${[meta.date, meta.estimated_duration, meta.word_count ? `${meta.word_count} words` : ''].filter(Boolean).join(' · ')}</p>
    </div>
    <div class="body">

      ${summary.executive ? `
      <h2>Executive Summary</h2>
      <p>${summary.executive}</p>
      ` : ''}

      ${participants.length > 0 ? `
      <h2>Participants</h2>
      <table>
        <tr><th>Name</th><th>Role</th><th>Speaking %</th></tr>
        ${participants.map(p => `<tr><td><strong>${p.display_name}</strong></td><td>${p.role || '—'}</td><td>${p.speaking_weight || 0}%</td></tr>`).join('')}
      </table>
      ` : ''}

      ${decisions.length > 0 ? `
      <h2>Key Decisions (${decisions.length})</h2>
      <table>
        <tr><th>#</th><th>Decision</th><th>Impact</th></tr>
        ${decisions.map((d, i) => `<tr><td>${i + 1}</td><td>${d.decision}${d.rationale ? `<br/><small style="color:#6b5c4e">Rationale: ${d.rationale}</small>` : ''}</td><td><span class="badge badge-${d.impact}">${d.impact}</span></td></tr>`).join('')}
      </table>
      ` : ''}

      ${actions.length > 0 ? `
      <h2>Action Items (${actions.length})</h2>
      <table>
        <tr><th>Task</th><th>Owner</th><th>Priority</th><th>Deadline</th></tr>
        ${actions.map(a => `<tr><td>${a.task}</td><td>${a.owner_display || 'Unassigned'}</td><td><span class="badge badge-${a.priority}">${a.priority}</span></td><td>${a.deadline || 'TBD'}</td></tr>`).join('')}
      </table>
      ` : ''}

      ${risks.length > 0 ? `
      <h2>Risks & Blockers (${risks.length})</h2>
      ${risks.map(r => `
        <div class="risk">
          <strong>[${r.severity}]</strong> ${r.description}
          ${r.mitigation_suggested ? `<br/><small style="color:#2e7d32">Mitigation: ${r.mitigation_suggested}</small>` : ''}
        </div>
      `).join('')}
      ` : ''}

      ${followUp.length > 0 ? `
      <h2>Follow-up Topics</h2>
      <ul>
        ${followUp.map(t => `<li>${t}</li>`).join('')}
      </ul>
      ` : ''}

    </div>
    <div class="footer">
      Generated by MeetingMind · AI-Powered Meeting Intelligence
    </div>
  </div>
</body>
</html>`;
}

/**
 * Send a meeting report via email.
 * @param {string} to - recipient email
 * @param {Object} report - full meeting report object
 * @returns {{ messageId: string, previewUrl?: string }}
 */
async function sendReport(to, report) {
  const transporter = await getTransporter();
  const meta = report.metadata || {};
  const subject = `Meeting Notes: ${meta.title || 'Meeting Report'}${meta.date ? ` — ${meta.date}` : ''}`;

  const info = await transporter.sendMail({
    from: process.env.SMTP_FROM || '"MeetingMind" <reports@meetingmind.ai>',
    to,
    subject,
    html: buildEmailHTML(report),
  });

  const result = { messageId: info.messageId };

  // For Ethereal test accounts, provide preview URL
  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) {
    result.previewUrl = previewUrl;
    console.log(`    📧 Preview: ${previewUrl}`);
  }

  return result;
}

module.exports = { sendReport };
