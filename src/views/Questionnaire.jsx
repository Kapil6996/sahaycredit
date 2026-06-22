import React, { useState, useEffect, useRef } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAppContext } from '../AppContext';

const questions = [
  {
    id: 1,
    text: "When receiving my monthly income, I usually first...",
    options: ["Save a fixed amount", "Pay off debts", "Pay essential bills", "Spend on what I want"]
  },
  {
    id: 2,
    text: "If faced with an unexpected expense of ₹10,000 today, I would...",
    options: ["Pay from savings", "Use a credit card", "Borrow from friends/family", "Not be able to pay it"]
  },
  {
    id: 3,
    text: "I track my daily expenses...",
    options: ["Strictly every day", "Usually once a week", "Roughly in my head", "Rarely or never"]
  },
  {
    id: 4,
    text: "When buying an expensive item, I usually...",
    options: ["Save up for it in advance", "Look for EMI options", "Buy it immediately on credit", "Wait for a major sale"]
  },
  {
    id: 5,
    text: "My attitude towards taking a loan is...",
    options: ["Only for assets (Home/Edu)", "Useful for business/growth", "Fine for lifestyle needs", "I avoid loans completely"]
  },
  {
    id: 6,
    text: "If my loan EMI is due tomorrow and I am short on cash, I would...",
    options: ["Break a fixed deposit/savings", "Borrow from a friend immediately", "Call the bank for an extension", "Skip the payment this month"]
  },
  {
    id: 7,
    text: "I review my financial goals...",
    options: ["Monthly", "Every few months", "Once a year", "I don't have financial goals"]
  },
  {
    id: 8,
    text: "When I see a new gadget I really want, but don't need...",
    options: ["I never buy it", "I wait 30 days before deciding", "I buy it if I have surplus", "I buy it immediately"]
  },
  {
    id: 9,
    text: "Regarding insurance (health/life), I...",
    options: ["Am fully covered", "Have basic coverage", "Plan to buy soon", "Don't believe in insurance"]
  },
  {
    id: 10,
    text: "I consider my knowledge of financial products to be...",
    options: ["Excellent", "Good", "Basic", "Poor"]
  },
  {
    id: 11,
    text: "If someone offered me an investment that doubles money in a month...",
    options: ["I would report it as a scam", "I would ignore it completely", "I would invest a small amount", "I would invest heavily"]
  },
  {
    id: 12,
    text: "My primary goal for the next 5 years is...",
    options: ["Buying a house/property", "Growing my business/career", "Saving for children's education", "Living comfortably day-to-day"]
  },
  {
    id: 13,
    text: "When I borrow money from a friend, I usually...",
    options: ["Pay it back before they ask", "Pay it exactly on the agreed date", "Ask for extra time if needed", "Wait for them to remind me"]
  },
  {
    id: 14,
    text: "I feel most stressed about money when...",
    options: ["I have no savings buffer", "I have outstanding debts", "My income drops", "I never stress about money"]
  },
  {
    id: 15,
    text: "To me, money primarily represents...",
    options: ["Security and stability", "Freedom and choices", "Status and success", "Survival"]
  }
];

const Questionnaire = () => {
  const { psychometricAnswers, setPsychometricAnswers, setCurrentView } = useAppContext();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  
  const startTimeRef = useRef(Date.now());

  useEffect(() => {
    // Reset timer when question changes
    startTimeRef.current = Date.now();
    setSelected(null);
  }, [currentIndex]);

  const handleSelect = (idx) => {
    if (selected !== null) return; // Prevent multiple clicks
    
    setSelected(idx);
    const responseTimeMs = Date.now() - startTimeRef.current;
    const questionId = questions[currentIndex].id;

    // Save answer
    setPsychometricAnswers(prev => [...prev, { questionId, answerIndex: idx, responseTimeMs }]);

    // Auto advance
    setTimeout(() => {
      if (currentIndex < questions.length - 1) {
        setCurrentIndex(prev => prev + 1);
      } else {
        setCurrentView('processing');
      }
    }, 400);
  };

  const currentQ = questions[currentIndex];
  const progressPercentage = ((currentIndex) / questions.length) * 100;

  return (
    <div className="flex flex-col h-full flex-grow relative pb-10 pt-4">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold">Quick Check</h2>
          <p className="text-gray-400 text-sm mt-1">Answer honestly to improve your score</p>
        </div>
        <div className="bg-surface-elevated px-3 py-1 rounded-pill text-accent-teal font-semibold text-sm">
          Q{currentIndex + 1} of 15
        </div>
      </div>

      {/* Progress Bar (internal to this component as per prompt, though there is a global one too) */}
      <div className="w-full h-1.5 bg-surface rounded-full mb-8 overflow-hidden">
        <div 
          className="h-full bg-accent-teal transition-all duration-300"
          style={{ width: `${progressPercentage}%` }}
        ></div>
      </div>

      <div className="flex-grow flex flex-col pt-4">
        <h3 className="text-xl text-white font-medium mb-8 leading-relaxed">
          {currentQ.text}
        </h3>
        
        <div className="space-y-4">
          {currentQ.options.map((option, idx) => {
            const isSelected = selected === idx;
            return (
              <button
                key={idx}
                onClick={() => handleSelect(idx)}
                disabled={selected !== null}
                className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all duration-200 text-left ${
                  isSelected 
                    ? 'bg-accent-teal/10 border-2 border-accent-teal shadow-[0_0_15px_rgba(0,191,165,0.2)]' 
                    : 'bg-surface border-2 border-transparent hover:ring-2 hover:ring-accent-teal/50'
                }`}
              >
                <span className={`text-base font-medium ${isSelected ? 'text-accent-teal' : 'text-gray-200'}`}>
                  {option}
                </span>
                {isSelected && (
                  <CheckCircle2 className="text-accent-teal w-6 h-6 animate-in zoom-in duration-200" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Questionnaire;
