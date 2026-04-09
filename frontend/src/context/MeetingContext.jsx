import { createContext, useContext, useReducer } from 'react';

const MeetingContext = createContext(null);
const MeetingDispatchContext = createContext(null);

/**
 * State shape:
 * {
 *   view: 'input' | 'processing' | 'report',
 *   transcript: string,
 *   report: MeetingIntelligenceReport | null,
 *   meetingId: string | null,
 *   agentTrace: AgentTrace[],
 *   error: { message: string, code: string } | null,
 *   meetings: Array<{ id, title, created_at }>,
 *   userEmail: string | null,
 * }
 */

const initialState = {
  view: 'input',
  transcript: '',
  report: null,
  meetingId: null,
  agentTrace: [],
  error: null,
  meetings: [],
  userEmail: null,
};

function meetingReducer(state, action) {
  switch (action.type) {
    case 'SET_TRANSCRIPT':
      return { ...state, transcript: action.payload, error: null };

    case 'START_PROCESSING':
      return {
        ...state,
        view: 'processing',
        report: null,
        meetingId: null,
        agentTrace: [],
        error: null,
      };

    case 'ADD_TRACE':
      return {
        ...state,
        agentTrace: [...state.agentTrace, action.payload],
      };

    case 'SET_REPORT':
      return {
        ...state,
        view: 'report',
        report: action.payload.report,
        meetingId: action.payload.id,
        agentTrace: action.payload.report.agent_trace || state.agentTrace,
      };

    case 'SET_ERROR':
      return {
        ...state,
        view: 'input',
        error: action.payload,
      };

    case 'RESET':
      return { ...initialState, meetings: state.meetings };

    case 'SET_MEETINGS':
      return { ...state, meetings: action.payload };

    case 'LOAD_REPORT':
      return {
        ...state,
        view: 'report',
        report: action.payload.report,
        meetingId: action.payload.id,
        agentTrace: action.payload.report?.agent_trace || [],
        transcript: '',
      };

    case 'UPDATE_ACTION_ITEM': {
      if (!state.report) return state;
      const updatedItems = state.report.action_items.map(item =>
        item.id === action.payload.id ? { ...item, ...action.payload.updates } : item
      );
      return {
        ...state,
        report: { ...state.report, action_items: updatedItems },
      };
    }

    case 'SET_USER_EMAIL':
      return { ...state, userEmail: action.payload };

    default:
      return state;
  }
}

export function MeetingProvider({ children }) {
  const [state, dispatch] = useReducer(meetingReducer, initialState);

  return (
    <MeetingContext.Provider value={state}>
      <MeetingDispatchContext.Provider value={dispatch}>
        {children}
      </MeetingDispatchContext.Provider>
    </MeetingContext.Provider>
  );
}

export function useMeeting() {
  const context = useContext(MeetingContext);
  if (!context && context !== initialState) {
    throw new Error('useMeeting must be used within MeetingProvider');
  }
  return context;
}

export function useMeetingDispatch() {
  const context = useContext(MeetingDispatchContext);
  if (!context) {
    throw new Error('useMeetingDispatch must be used within MeetingProvider');
  }
  return context;
}
