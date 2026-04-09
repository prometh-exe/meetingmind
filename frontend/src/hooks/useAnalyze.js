import { useCallback } from 'react';
import { useMeetingDispatch } from '../context/MeetingContext.jsx';

const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : '/api';

/**
 * Custom hook for analyzing transcripts via SSE and managing meetings.
 */
export function useAnalyze() {
  const dispatch = useMeetingDispatch();

  /**
   * Submit a transcript for analysis.
   * Streams agent_trace updates via SSE, then dispatches the final report.
   */
  const analyze = useCallback(async (transcript) => {
    dispatch({ type: 'START_PROCESSING' });

    try {
      const response = await fetch(`${API_BASE}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript }),
      });

      if (!response.ok && !response.body) {
        const err = await response.json().catch(() => ({ error: 'Network error' }));
        throw new Error(err.error || `HTTP ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const jsonStr = line.slice(6).trim();
          if (!jsonStr) continue;

          try {
            const event = JSON.parse(jsonStr);

            if (event.type === 'trace') {
              dispatch({ type: 'ADD_TRACE', payload: event.payload });
            } else if (event.type === 'complete') {
              dispatch({
                type: 'SET_REPORT',
                payload: { id: event.payload.id, report: event.payload },
              });
            } else if (event.type === 'error') {
              dispatch({
                type: 'SET_ERROR',
                payload: { message: event.payload.error, code: event.payload.code },
              });
            }
          } catch {
            // Skip malformed SSE events
          }
        }
      }
    } catch (err) {
      dispatch({
        type: 'SET_ERROR',
        payload: { message: err.message, code: 'NETWORK_ERROR' },
      });
    }
  }, [dispatch]);

  /**
   * Fetch list of saved meetings.
   */
  const fetchMeetings = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE}/meetings`);
      const data = await response.json();
      dispatch({ type: 'SET_MEETINGS', payload: data.meetings || [] });
    } catch (err) {
      console.error('Failed to fetch meetings:', err);
    }
  }, [dispatch]);

  /**
   * Load a specific meeting report by ID.
   */
  const loadMeeting = useCallback(async (id) => {
    try {
      const response = await fetch(`${API_BASE}/meetings/${id}`);
      const data = await response.json();
      dispatch({
        type: 'LOAD_REPORT',
        payload: { id: data.id, report: data.report },
      });
    } catch (err) {
      dispatch({
        type: 'SET_ERROR',
        payload: { message: err.message, code: 'LOAD_ERROR' },
      });
    }
  }, [dispatch]);

  /**
   * Update a meeting's report (PATCH).
   */
  const patchMeeting = useCallback(async (id, patch) => {
    try {
      await fetch(`${API_BASE}/meetings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
    } catch (err) {
      console.error('Failed to patch meeting:', err);
    }
  }, []);

  /**
   * Reset to initial state.
   */
  const reset = useCallback(() => {
    dispatch({ type: 'RESET' });
  }, [dispatch]);

  return { analyze, fetchMeetings, loadMeeting, patchMeeting, reset };
}
