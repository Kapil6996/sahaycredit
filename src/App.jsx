import React, { useEffect } from 'react';
import * as ort from 'onnxruntime-web';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import { useAppContext } from './AppContext';
import BottomNav from './components/BottomNav';
import ProgressBar from './components/ProgressBar';

import Landing from './views/Landing';
import Onboarding from './views/Onboarding';
import Consent from './views/Consent';
import Questionnaire from './views/Questionnaire';
import Processing from './views/Processing';
import Score from './views/Score';
import Lender from './views/Lender';
import Profile from './views/Profile';

function App() {
  const { currentView, setCurrentView, setOnnxSession, onnxFailed, setOnnxFailed } = useAppContext();

  useEffect(() => {
    async function loadModel() {
      try {
        const session = await ort.InferenceSession.create('/model/sahaycredit.onnx');
        setOnnxSession(session);
        setOnnxFailed(false);
        console.log('ONNX model loaded successfully');
      } catch (err) {
        console.warn('Failed to load ONNX model — falling back to JS scorer:', err);
        setOnnxSession(null);
        setOnnxFailed(true);
      }
    }
    loadModel();
  }, [setOnnxSession, setOnnxFailed]);

  const renderView = () => {
    switch (currentView) {
      case 'landing':       return <Landing />;
      case 'onboarding':    return <Onboarding />;
      case 'consent':       return <Consent />;
      case 'questionnaire': return <Questionnaire />;
      case 'processing':    return <Processing />;
      case 'score':         return <Score />;
      case 'lender':        return <Lender />;
      case 'profile':       return <Profile />;
      default:              return <Landing />;
    }
  };

  const showProgressBar = ['onboarding', 'consent', 'questionnaire', 'processing'].includes(currentView);
  const showBottomNav   = ['landing', 'score', 'lender', 'profile'].includes(currentView);
  const showBackButton  = ['onboarding', 'consent', 'questionnaire', 'score', 'lender', 'profile'].includes(currentView);

  const backMap = {
    onboarding:    'landing',
    consent:       'onboarding',
    questionnaire: 'consent',
    score:         'landing',
    lender:        'landing',
    profile:       'landing',
  };

  return (
    <div className="flex flex-col min-h-screen bg-bg text-white relative">
      {/* ── Dev banner: ONNX fallback ── */}
      {onnxFailed && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 flex items-center space-x-2 text-amber-400 text-xs font-medium z-50">
          <AlertTriangle size={14} />
          <span>⚠ ONNX model not loaded — using fallback scorer</span>
        </div>
      )}

      {showProgressBar && <ProgressBar />}

      {/* ── Back button (hidden on landing + processing) ── */}
      {showBackButton && (
        <button
          onClick={() => setCurrentView(backMap[currentView])}
          className="absolute top-3 left-3 z-50 w-9 h-9 flex items-center justify-center rounded-full bg-surface-elevated/80 backdrop-blur active:scale-90 transition-transform"
          style={{ top: showProgressBar ? '2.5rem' : '0.75rem' }}
        >
          <ArrowLeft size={18} className="text-gray-300" />
        </button>
      )}

      <main className={`flex-grow flex flex-col px-4 ${showBottomNav ? 'pb-24' : 'pb-6'}`}>
        {renderView()}
      </main>

      {showBottomNav && <BottomNav />}
    </div>
  );
}

export default App;
