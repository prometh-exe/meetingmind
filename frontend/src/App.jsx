import { useState, useEffect } from 'react';
import { useMeeting, useMeetingDispatch } from './context/MeetingContext.jsx';
import LandingPage from './components/LandingPage.jsx';
import TranscriptInput from './components/TranscriptInput.jsx';
import ProcessingView from './components/ProcessingView.jsx';
import ReportDashboard from './components/ReportDashboard.jsx';

export default function App() {
  const { view } = useMeeting();
  const dispatch = useMeetingDispatch();
  const [showLanding, setShowLanding] = useState(true);

  // Restore email from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('meetingmind_email');
    if (saved) {
      dispatch({ type: 'SET_USER_EMAIL', payload: saved });
    }
  }, [dispatch]);

  const handleAuth = ({ email }) => {
    // Persist email to localStorage
    localStorage.setItem('meetingmind_email', email);
    dispatch({ type: 'SET_USER_EMAIL', payload: email });
    setShowLanding(false);
  };

  if (showLanding) {
    return <LandingPage onAuth={handleAuth} />;
  }

  return (
    <div className="min-h-screen" style={{ background: '#EDE8DC' }}>
      {/* Subtle warm gradient */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-gradient-radial from-accent-violet/[0.03] via-transparent to-transparent" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[400px] bg-gradient-radial from-accent-emerald/[0.03] via-transparent to-transparent" />
      </div>

      {/* Main content */}
      <div className="relative z-10">
        {view === 'input' && <TranscriptInput />}
        {view === 'processing' && <ProcessingView />}
        {view === 'report' && <ReportDashboard />}
      </div>
    </div>
  );
}
