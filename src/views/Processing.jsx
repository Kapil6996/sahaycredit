import React, { useEffect, useState, useRef } from 'react';
import { Check } from 'lucide-react';
import { useAppContext } from '../AppContext';
import { computeScore } from '../scoring';

const FOOTER_TEXTS = [
  'Your data never left your device',
  '18 signals processed',
  'ONNX inference — gradient-only federated upload',
  'AES-256-GCM encrypted throughout',
  'RBI Account Aggregator compliant'
];

const PHASES = [
  { label: 'Initialising ONNX runtime…',    progress: 0,   endMs: 600   },
  { label: 'Extracting 18 features…',        progress: 30,  endMs: 1200  },
  { label: 'Running XGBoost inference…',      progress: 55,  endMs: 1800  },
  { label: 'Computing SHAP attribution…',     progress: 75,  endMs: 2400  },
  { label: 'Calculating loan eligibility…',   progress: 95,  endMs: 2900  },
  { label: 'Score computed.',                 progress: 100, endMs: 3200  },
];

const Processing = () => {
  const {
    borrower, aaData, psychometricAnswers, onnxSession, consentToken,
    setCurrentView, setScoreResult
  } = useAppContext();

  const [phaseIdx, setPhaseIdx]       = useState(0);
  const [footerIdx, setFooterIdx]     = useState(0);
  const scorePromiseRef               = useRef(null);
  const cancelledRef                  = useRef(false);
  const computeStartedRef             = useRef(false);

  // ── Launch scoring + phase animation concurrently ──
  useEffect(() => {
    cancelledRef.current = false;

    // Prevent double-execution in React Strict Mode which causes ONNX "Session already started" errors
    if (!computeStartedRef.current) {
      computeStartedRef.current = true;
      scorePromiseRef.current = computeScore({
        borrower, aaData, psychometricAnswers, onnxSession, consentToken
      });
    }

    // Schedule visual phase transitions
    PHASES.forEach((phase, idx) => {
      if (idx === 0) return; // starts at 0
      setTimeout(() => {
        if (!cancelledRef.current) setPhaseIdx(idx);
      }, phase.endMs - 600); // offset so each appears at the right time
    });

    // When final phase fires, wait for score, then navigate
    setTimeout(async () => {
      if (cancelledRef.current) return;
      try {
        const result = await scorePromiseRef.current;
        if (cancelledRef.current) return;
        setScoreResult(result);
        setTimeout(() => {
          if (!cancelledRef.current) setCurrentView('score');
        }, 300);
      } catch (err) {
        console.error('Scoring failed:', err);
      }
    }, PHASES[PHASES.length - 1].endMs);

    return () => { cancelledRef.current = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Rotating footer text ──
  useEffect(() => {
    const interval = setInterval(() => {
      setFooterIdx(prev => (prev + 1) % FOOTER_TEXTS.length);
    }, 800);
    return () => clearInterval(interval);
  }, []);

  const currentPhase = PHASES[phaseIdx];
  const isDone       = phaseIdx === PHASES.length - 1;

  return (
    <div className="flex flex-col items-center justify-center h-full flex-grow px-6">
      {/* ── Pulsing circle / checkmark ── */}
      <div className="relative w-28 h-28 flex items-center justify-center mb-10">
        {/* Outer ring */}
        <div className="absolute inset-0 rounded-full border-4 border-surface-elevated" />

        {/* Spinning arc (hidden when done) */}
        {!isDone && (
          <div className="absolute inset-0 rounded-full border-4 border-accent-teal border-t-transparent animate-spin" />
        )}

        {/* Pulsing glow */}
        {!isDone && (
          <div className="absolute inset-[-6px] rounded-full bg-accent-teal/10 animate-pulse" />
        )}

        {/* Center icon */}
        {isDone ? (
          <Check className="text-accent-teal w-12 h-12" strokeWidth={2.5} />
        ) : (
          <span className="text-xl font-bold text-accent-teal animate-pulse tracking-wide">AI</span>
        )}
      </div>

      {/* ── Progress bar ── */}
      <div className="w-full max-w-xs mb-8">
        <div className="w-full h-2 bg-surface rounded-full overflow-hidden">
          <div
            className="h-full bg-accent-teal rounded-full transition-all duration-500 ease-out"
            style={{ width: `${currentPhase.progress}%` }}
          />
        </div>
        <div className="flex justify-between mt-2">
          <span className="text-xs text-gray-500">{currentPhase.progress}%</span>
          <span className="text-xs text-gray-500">100%</span>
        </div>
      </div>

      {/* ── Phase steps list ── */}
      <div className="w-full max-w-xs space-y-2.5 mb-10">
        {PHASES.map((phase, idx) => {
          const isActive    = idx === phaseIdx;
          const isCompleted = idx < phaseIdx;
          const isPending   = idx > phaseIdx;
          return (
            <div
              key={idx}
              className={`flex items-center space-x-3 transition-all duration-500 ${
                isActive    ? 'text-accent-teal'   :
                isCompleted ? 'text-gray-500'      :
                              'text-gray-700'
              }`}
            >
              {/* Indicator */}
              {isCompleted && <Check size={14} className="text-accent-teal shrink-0" />}
              {isActive    && <span className="w-2 h-2 rounded-full bg-accent-teal animate-pulse shrink-0" />}
              {isPending   && <span className="w-2 h-2 rounded-full bg-gray-700 shrink-0" />}

              <span className={`text-sm font-medium ${isActive ? 'translate-x-0' : ''}`}>
                {phase.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* ── Heading ── */}
      <h2 className="text-2xl font-bold text-white mb-1">Analyzing Profile</h2>
      <p className="text-gray-400 text-sm mb-8">On-device inference · No data leaves your phone</p>

      {/* ── Rotating footer ── */}
      <div className="h-6 overflow-hidden">
        <p
          key={footerIdx}
          className="text-xs text-gray-600 text-center animate-in fade-in slide-in-from-bottom-2 duration-300"
        >
          {FOOTER_TEXTS[footerIdx]}
        </p>
      </div>
    </div>
  );
};

export default Processing;
