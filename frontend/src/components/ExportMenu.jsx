import { useState, useRef, useEffect } from 'react';
import { useMeeting } from '../context/MeetingContext.jsx';

export default function ExportMenu({ report }) {
  const [open, setOpen] = useState(false);
  const [emailStatus, setEmailStatus] = useState(null); // null | 'sending' | 'sent' | 'error'
  const menuRef = useRef(null);
  const { userEmail } = useMeeting();

  useEffect(() => {
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  if (!report) return null;

  const downloadFile = (content, filename, mime) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    setOpen(false);
  };

  const exportJSON = () => {
    downloadFile(JSON.stringify(report, null, 2), 'meeting-report.json', 'application/json');
  };

  const exportMarkdown = () => {
    const md = buildMarkdown(report);
    downloadFile(md, 'meeting-report.md', 'text/markdown');
  };

  const exportCSV = () => {
    const csv = buildCSV(report.action_items || []);
    downloadFile(csv, 'action-items.csv', 'text/csv');
  };

  const emailReport = async () => {
    if (!userEmail) {
      setEmailStatus('error');
      setTimeout(() => setEmailStatus(null), 3000);
      return;
    }
    setEmailStatus('sending');
    try {
      const apiBase = import.meta.env.VITE_API_URL
        ? `${import.meta.env.VITE_API_URL}/api`
        : '/api';
      const res = await fetch(`${apiBase}/email-report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail, report }),
      });
      if (!res.ok) throw new Error('Failed to send');
      setEmailStatus('sent');
      setTimeout(() => { setEmailStatus(null); setOpen(false); }, 2500);
    } catch {
      setEmailStatus('error');
      setTimeout(() => setEmailStatus(null), 3000);
    }
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        id="export-btn"
        onClick={() => setOpen(!open)}
        className="btn-secondary text-sm flex items-center gap-2"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        Export
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-56 glass-card p-1.5 z-50 animate-fade-in-up">
          <button
            onClick={exportJSON}
            className="w-full text-left px-3 py-2 rounded-lg hover:bg-surface-400/10 transition-colors text-sm text-surface-700 flex items-center gap-2"
          >
            <span className="text-accent-violet">{ '{}'  }</span>
            JSON Report
          </button>
          <button
            onClick={exportMarkdown}
            className="w-full text-left px-3 py-2 rounded-lg hover:bg-surface-400/10 transition-colors text-sm text-surface-700 flex items-center gap-2"
          >
            <span className="text-accent-emerald">MD</span>
            Markdown Report
          </button>
          <button
            onClick={exportCSV}
            className="w-full text-left px-3 py-2 rounded-lg hover:bg-surface-400/10 transition-colors text-sm text-surface-700 flex items-center gap-2"
          >
            <span className="text-accent-amber">CSV</span>
            Action Items CSV
          </button>

          {/* Divider */}
          <div className="h-px bg-surface-400/15 my-1.5 mx-2" />

          {/* Email report */}
          <button
            onClick={emailReport}
            disabled={emailStatus === 'sending'}
            className="w-full text-left px-3 py-2 rounded-lg hover:bg-surface-400/10 transition-colors text-sm text-surface-700 flex items-center gap-2"
          >
            <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} style={{ color: '#C84B1A' }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            <span className="flex-1">
              {emailStatus === 'sending' && 'Sending...'}
              {emailStatus === 'sent' && '✓ Sent!'}
              {emailStatus === 'error' && 'Email failed'}
              {emailStatus === null && 'Email Report'}
            </span>
          </button>

          {userEmail && emailStatus === null && (
            <div className="px-3 pb-1" style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 9, color: 'rgba(43,31,14,0.4)',
              letterSpacing: '0.05em',
            }}>
              → {userEmail}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function buildMarkdown(report) {
  const lines = [];
  const meta = report.metadata || {};
  lines.push(`# ${meta.title || 'Meeting Report'}`);
  lines.push('');
  if (meta.date) lines.push(`**Date:** ${meta.date}`);
  if (meta.estimated_duration) lines.push(`**Duration:** ${meta.estimated_duration}`);
  if (meta.word_count) lines.push(`**Words:** ${meta.word_count}`);
  lines.push('');

  if (report.summary?.executive) {
    lines.push('## Executive Summary');
    lines.push('');
    lines.push(report.summary.executive);
    lines.push('');
  }

  if (report.participants?.length > 0) {
    lines.push('## Participants');
    lines.push('');
    lines.push('| Name | Role | Speaking Weight |');
    lines.push('|------|------|----------------|');
    report.participants.forEach(p => {
      lines.push(`| ${p.display_name} | ${p.role} | ${p.speaking_weight}% |`);
    });
    lines.push('');
  }

  if (report.key_decisions?.length > 0) {
    lines.push('## Key Decisions');
    lines.push('');
    report.key_decisions.forEach((d, i) => {
      lines.push(`${i + 1}. **${d.decision}** (Impact: ${d.impact})`);
      if (d.rationale) lines.push(`   - Rationale: ${d.rationale}`);
      lines.push('');
    });
  }

  if (report.action_items?.length > 0) {
    lines.push('## Action Items');
    lines.push('');
    lines.push('| Task | Owner | Priority | Deadline |');
    lines.push('|------|-------|----------|----------|');
    report.action_items.forEach(item => {
      lines.push(`| ${item.task} | ${item.owner_display || 'Unassigned'} | ${item.priority} | ${item.deadline || 'TBD'} |`);
    });
    lines.push('');
  }

  if (report.risks_and_blockers?.length > 0) {
    lines.push('## Risks & Blockers');
    lines.push('');
    report.risks_and_blockers.forEach((r, i) => {
      lines.push(`${i + 1}. **[${r.severity}]** ${r.description}`);
      if (r.mitigation_suggested) lines.push(`   - Mitigation: ${r.mitigation_suggested}`);
      lines.push('');
    });
  }

  if (report.follow_up_topics?.length > 0) {
    lines.push('## Follow-up Topics');
    lines.push('');
    report.follow_up_topics.forEach(t => lines.push(`- ${t}`));
    lines.push('');
  }

  return lines.join('\n');
}

function buildCSV(items) {
  const headers = ['ID', 'Task', 'Owner', 'Priority', 'Deadline', 'Deadline Confidence', 'Status', 'Tags'];
  const rows = items.map(item => [
    item.id,
    `"${(item.task || '').replace(/"/g, '""')}"`,
    item.owner_display || 'Unassigned',
    item.priority,
    item.deadline || 'TBD',
    item.deadline_confidence || 'none',
    item.status || 'open',
    (item.tags || []).join('; '),
  ]);

  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}
