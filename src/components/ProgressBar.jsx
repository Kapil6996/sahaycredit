import React from 'react';
import { useAppContext } from '../AppContext';

const STEP_LABELS = ['Details', 'Consent', 'Assessment', 'Score'];

const ProgressBar = () => {
  const { currentView } = useAppContext();

  const steps = ['onboarding', 'consent', 'questionnaire', 'processing'];
  const currentIndex = steps.indexOf(currentView);
  if (currentIndex === -1) return null;

  return (
    <div className="w-full px-4 pt-3 pb-2 bg-bg sticky top-0 z-50">
      {/* Step dots + connecting lines */}
      <div className="flex items-center justify-between">
        {steps.map((_, idx) => (
          <React.Fragment key={idx}>
            <div className="flex flex-col items-center">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-500 ${
                idx < currentIndex  ? 'bg-accent-teal text-bg' :
                idx === currentIndex ? 'bg-accent-teal/20 text-accent-teal ring-2 ring-accent-teal' :
                                       'bg-surface-elevated text-gray-500'
              }`}>
                {idx < currentIndex ? '✓' : idx + 1}
              </div>
              <span className={`text-[10px] mt-1 font-medium ${
                idx <= currentIndex ? 'text-accent-teal' : 'text-gray-600'
              }`}>
                {STEP_LABELS[idx]}
              </span>
            </div>
            {idx < steps.length - 1 && (
              <div className="flex-1 mx-2 -mt-4">
                <div className="h-0.5 bg-surface-elevated rounded-full overflow-hidden">
                  <div
                    className="h-full bg-accent-teal transition-all duration-500"
                    style={{ width: idx < currentIndex ? '100%' : '0%' }}
                  />
                </div>
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

export default ProgressBar;
