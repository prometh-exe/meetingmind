import { useState } from 'react';
import { useMeetingDispatch } from '../context/MeetingContext.jsx';

const PRIORITY_BADGE = {
  critical: 'badge-critical',
  high: 'badge-high',
  medium: 'badge-medium',
  low: 'badge-low',
};

const STATUS_OPTIONS = ['open', 'in_progress', 'done'];

export default function ActionItemsTable({ actionItems, participants }) {
  const dispatch = useMeetingDispatch();
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('priority');
  const [editingId, setEditingId] = useState(null);
  const [editValues, setEditValues] = useState({});

  if (!actionItems || actionItems.length === 0) {
    return (
      <div className="glass-card p-6 animate-fade-in-up">
        <h2 className="section-title">
          <svg className="w-5 h-5 text-accent-emerald" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          Action Items
        </h2>
        <p className="text-surface-500 text-sm mt-3">No action items extracted from this transcript.</p>
      </div>
    );
  }

  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };

  let filtered = [...actionItems];
  if (filter !== 'all') {
    filtered = filtered.filter(item => item.priority === filter);
  }

  filtered.sort((a, b) => {
    if (sortBy === 'priority') return (priorityOrder[a.priority] ?? 4) - (priorityOrder[b.priority] ?? 4);
    if (sortBy === 'owner') return (a.owner_display || '').localeCompare(b.owner_display || '');
    if (sortBy === 'deadline') return (a.deadline || 'zzz').localeCompare(b.deadline || 'zzz');
    return 0;
  });

  const handleEdit = (item) => {
    setEditingId(item.id);
    setEditValues({ task: item.task, owner_id: item.owner_id, status: item.status || 'open' });
  };

  const handleSave = (itemId) => {
    const ownerParticipant = participants?.find(p => p.id === editValues.owner_id);
    dispatch({
      type: 'UPDATE_ACTION_ITEM',
      payload: {
        id: itemId,
        updates: {
          task: editValues.task,
          owner_id: editValues.owner_id,
          owner_display: ownerParticipant?.display_name || editValues.owner_id,
          status: editValues.status,
        },
      },
    });
    setEditingId(null);
  };

  const counts = {
    all: actionItems.length,
    critical: actionItems.filter(i => i.priority === 'critical').length,
    high: actionItems.filter(i => i.priority === 'high').length,
    medium: actionItems.filter(i => i.priority === 'medium').length,
    low: actionItems.filter(i => i.priority === 'low').length,
  };

  return (
    <div className="glass-card p-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <h2 className="section-title">
          <svg className="w-5 h-5 text-accent-emerald" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
          </svg>
          Action Items
          <span className="text-sm font-normal text-surface-500 ml-1">({actionItems.length})</span>
        </h2>
        <div className="flex items-center gap-2">
          <select
            id="action-sort"
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            className="text-xs bg-white/60 border border-surface-400/30 rounded-lg px-2 py-1.5 text-surface-700
                       focus:outline-none focus:border-accent-violet/50"
          >
            <option value="priority">Sort: Priority</option>
            <option value="owner">Sort: Owner</option>
            <option value="deadline">Sort: Deadline</option>
          </select>
        </div>
      </div>

      {/* Filter chips */}
      <div className="flex flex-wrap gap-2 mb-4">
        {Object.entries(counts).map(([key, count]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`text-xs px-3 py-1.5 rounded-lg transition-all font-medium ${
              filter === key
                ? 'bg-accent-violet/10 text-accent-violet border border-accent-violet/25'
                : 'bg-white/40 text-surface-500 border border-transparent hover:border-surface-400/20'
            }`}
          >
            {key === 'all' ? 'All' : key.charAt(0).toUpperCase() + key.slice(1)} ({count})
          </button>
        ))}
      </div>

      {/* Items */}
      <div className="space-y-3">
        {filtered.map((item) => {
          const isEditing = editingId === item.id;

          return (
            <div
              key={item.id}
              className="group bg-white/40 border border-surface-400/15 rounded-xl p-4 hover:border-accent-violet/20 transition-all"
            >
              {isEditing ? (
                /* Editing mode */
                <div className="space-y-3">
                  <textarea
                    value={editValues.task}
                    onChange={e => setEditValues({ ...editValues, task: e.target.value })}
                    className="input-field w-full text-sm min-h-[60px] resize-y"
                  />
                  <div className="flex gap-3 items-center flex-wrap">
                    <select
                      value={editValues.owner_id || 'unassigned'}
                      onChange={e => setEditValues({ ...editValues, owner_id: e.target.value })}
                      className="text-xs bg-white/60 border border-surface-400/30 rounded-lg px-2 py-1.5 text-surface-700
                                 focus:outline-none focus:border-accent-violet/50"
                    >
                      <option value="unassigned">Unassigned</option>
                      {(participants || []).map(p => (
                        <option key={p.id} value={p.id}>{p.display_name}</option>
                      ))}
                    </select>
                    <select
                      value={editValues.status}
                      onChange={e => setEditValues({ ...editValues, status: e.target.value })}
                      className="text-xs bg-white/60 border border-surface-400/30 rounded-lg px-2 py-1.5 text-surface-700
                                 focus:outline-none focus:border-accent-violet/50"
                    >
                      {STATUS_OPTIONS.map(s => (
                        <option key={s} value={s}>{s.replace('_', ' ')}</option>
                      ))}
                    </select>
                    <div className="flex-1" />
                    <button onClick={() => setEditingId(null)} className="text-xs text-surface-500 hover:text-surface-800">Cancel</button>
                    <button onClick={() => handleSave(item.id)} className="text-xs bg-accent-violet/10 text-accent-violet px-3 py-1 rounded-lg hover:bg-accent-violet/20">Save</button>
                  </div>
                </div>
              ) : (
                /* Display mode */
                <>
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      <span className={PRIORITY_BADGE[item.priority] || 'badge-low'}>
                        {item.priority}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-surface-800 leading-relaxed">{item.task}</p>
                      <div className="flex items-center gap-3 mt-2 flex-wrap">
                        <span className="text-xs text-surface-500 flex items-center gap-1">
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                          {item.owner_display || 'Unassigned'}
                        </span>
                        {item.deadline && item.deadline !== 'TBD' && (
                          <span className="text-xs text-surface-500 flex items-center gap-1">
                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            {item.deadline}
                            {item.deadline_confidence === 'inferred' && (
                              <span className="text-[10px] text-amber-600/60">(inferred)</span>
                            )}
                          </span>
                        )}
                        {item.tags && item.tags.length > 0 && (
                          <div className="flex gap-1">
                            {item.tags.map(tag => (
                              <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-surface-400/10 text-surface-500">
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => handleEdit(item)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg hover:bg-surface-400/10"
                      title="Edit"
                    >
                      <svg className="w-3.5 h-3.5 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                  </div>
                  {item.source_quote && (
                    <div className="mt-2 ml-[52px] text-xs text-surface-500 italic border-l-2 border-surface-400/20 pl-3">
                      "{item.source_quote}"
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
