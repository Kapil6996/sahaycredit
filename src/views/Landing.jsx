import React, { useEffect, useState } from 'react';
import { Menu, Search, Activity, FileText, PieChart, ShieldCheck, Smartphone, Zap, Link as LinkIcon, ArrowRight } from 'lucide-react';
import { useAppContext } from '../AppContext';
import { encryptAaData } from '../crypto';

const fmt = (n) =>
  typeof n === 'number' ? `₹${n.toLocaleString('en-IN')}` : (n || '-');

const Landing = () => {
  const {
    setCurrentView, setBorrower, setConsentGranted, setConsentToken,
    setAaData, setAaEncrypted, setPsychometricAnswers, scoreResult
  } = useAppContext();

  const [scoreDisplay, setScoreDisplay] = useState(0);
  const targetScore = scoreResult?.score || 0;
  const hasScore = !!scoreResult?.score;

  useEffect(() => {
    if (!hasScore) return;
    let startTimestamp = null;
    const duration = 1500;
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const ease = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setScoreDisplay(Math.floor(ease * targetScore));
      if (progress < 1) window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  }, [hasScore, targetScore]);

  const runDemo = async () => {
    setBorrower({
      name: 'Ramesh Kumar',
      occupation: 'Kirana Owner',
      city: 'Meerut',
      monthlyIncome: 40000,
      loanAmount: 200000,
      phone: '9876543210',
      aadhaar: '1234'
    });

    const rawAaData = { upi: true, telecom: true, geoStability: true, gst: false };
    const encrypted = await encryptAaData(rawAaData);
    setAaEncrypted(encrypted);
    setAaData(rawAaData);
    setConsentGranted(true);
    setConsentToken(`AA-2024-${crypto.randomUUID().slice(0, 8).toUpperCase()}`);

    const demoAnswers = [
      { questionId: 1,  answerIndex: 0, responseTimeMs: 2100 },
      { questionId: 2,  answerIndex: 0, responseTimeMs: 1800 },
      { questionId: 3,  answerIndex: 1, responseTimeMs: 2400 },
      { questionId: 4,  answerIndex: 0, responseTimeMs: 1600 },
      { questionId: 5,  answerIndex: 0, responseTimeMs: 3200 },
      { questionId: 6,  answerIndex: 0, responseTimeMs: 2800 },
      { questionId: 7,  answerIndex: 0, responseTimeMs: 1900 },
      { questionId: 8,  answerIndex: 1, responseTimeMs: 2500 },
      { questionId: 9,  answerIndex: 0, responseTimeMs: 1700 },
      { questionId: 10, answerIndex: 1, responseTimeMs: 2200 },
      { questionId: 11, answerIndex: 0, responseTimeMs: 1500 },
      { questionId: 12, answerIndex: 1, responseTimeMs: 3000 },
      { questionId: 13, answerIndex: 0, responseTimeMs: 1400 },
      { questionId: 14, answerIndex: 0, responseTimeMs: 2600 },
      { questionId: 15, answerIndex: 1, responseTimeMs: 2000 },
    ];
    setPsychometricAnswers(demoAnswers);

    const views = ['onboarding', 'consent', 'questionnaire', 'processing'];
    let idx = 0;
    const nextView = () => {
      if (idx < views.length) {
        setCurrentView(views[idx]);
        idx++;
        setTimeout(nextView, 1000);
      }
    };
    nextView();
  };

  // ── Unauthenticated / No Data State ──
  if (!hasScore) {
    return (
      <div className="flex flex-col h-full flex-grow pt-8 pb-10 overflow-y-auto scrollbar-hide px-2">
        <div className="flex flex-col items-center text-center space-y-6 mt-4">
          <div className="w-20 h-20 bg-accent-teal/10 rounded-full flex items-center justify-center mb-2 relative">
            <ShieldCheck size={40} className="text-accent-teal" />
            <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-surface-elevated rounded-full flex items-center justify-center shadow-lg border border-gray-800">
              <Zap size={16} className="text-accent-gold" />
            </div>
          </div>
          
          <h1 className="text-3xl font-bold tracking-tight">SahayCredit</h1>
          
          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-gray-200">Unlock instant credit using your digital footprint.</h2>
            <p className="text-gray-400 text-sm max-w-xs mx-auto">No traditional credit history required. We assess your unique profile securely on your device.</p>
          </div>

          <div className="bg-surface-elevated rounded-2xl p-5 w-full space-y-4 text-left border border-gray-800 mt-6 shadow-xl">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
                <Smartphone size={16} className="text-blue-400" />
              </div>
              <div className="text-sm">
                <div className="font-semibold text-gray-200">100% On-Device Privacy</div>
                <div className="text-gray-500 text-xs">Your personal data never leaves your phone.</div>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-full bg-accent-teal/10 flex items-center justify-center shrink-0">
                <LinkIcon size={16} className="text-accent-teal" />
              </div>
              <div className="text-sm">
                <div className="font-semibold text-gray-200">Account Aggregator</div>
                <div className="text-gray-500 text-xs">Secure data sharing via RBI-regulated gateways.</div>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-full bg-accent-gold/10 flex items-center justify-center shrink-0">
                <Zap size={16} className="text-accent-gold" />
              </div>
              <div className="text-sm">
                <div className="font-semibold text-gray-200">Instant AI Approval</div>
                <div className="text-gray-500 text-xs">Advanced ONNX inference in milliseconds.</div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-auto pt-10 pb-4 space-y-4">
          <button
            onClick={() => setCurrentView('onboarding')}
            className="w-full bg-accent-teal text-bg font-bold py-4 rounded-pill shadow-[0_0_20px_rgba(0,191,165,0.3)] active:scale-95 transition-transform flex items-center justify-center space-x-2"
          >
            <span>Check My Eligibility</span>
            <ArrowRight size={18} />
          </button>

          <button
            onClick={runDemo}
            className="w-full text-center text-sm text-accent-gold underline underline-offset-4 opacity-80 hover:opacity-100 active:scale-95 transition-transform"
          >
            Try Demo →
          </button>
        </div>
      </div>
    );
  }

  // ── Dashboard State (Real Data) ──
  return (
    <div className="flex flex-col h-full space-y-6 flex-grow overflow-y-auto pb-10 scrollbar-hide -mx-4 px-4">
      {/* Navbar */}
      <div className="flex justify-between items-center py-4">
        <Menu className="text-white w-6 h-6" />
        <h1 className="text-xl font-bold text-white tracking-wide">SahayCredit</h1>
        <Search className="text-white w-6 h-6 cursor-pointer" />
      </div>

      {/* Hero */}
      <div className="flex flex-col items-center mt-2">
        <div className="text-[80px] font-bold text-accent-teal leading-none tabular-nums">
          {scoreDisplay}
        </div>
        <p className="text-gray-400 text-sm mt-2">Score updated · High confidence</p>
      </div>

      {/* Stats Summary Cards */}
      <div className="flex overflow-x-auto snap-x snap-mandatory space-x-4 pb-4 -mx-4 px-4">
        <div className="snap-center shrink-0 w-64 bg-surface-elevated p-5 rounded-card border border-gray-800 shadow-lg">
          <div className="flex items-center space-x-2 text-accent-teal mb-2">
            <Activity size={18} />
            <span className="text-sm font-semibold uppercase tracking-wider">Signals Validated</span>
          </div>
          <div className="text-3xl font-bold text-white mt-1">{scoreResult.signalCount}</div>
          <p className="text-xs text-gray-500 mt-2">UPI, Telecom, Psycho + metadata</p>
        </div>
        <div className="snap-center shrink-0 w-64 bg-surface-elevated p-5 rounded-card border border-gray-800 shadow-lg">
          <div className="flex items-center space-x-2 text-blue-400 mb-2">
            <ShieldCheck size={18} />
            <span className="text-sm font-semibold uppercase tracking-wider">Audit Security</span>
          </div>
          <div className="text-lg font-mono font-bold text-gray-300 mt-1 truncate">{scoreResult.auditId}</div>
          <p className="text-xs text-gray-500 mt-2">AES-256-GCM Secured</p>
        </div>
      </div>

      {/* Quick Actions row */}
      <div className="grid grid-cols-3 gap-4">
        <div 
          onClick={() => setCurrentView('score')}
          className="bg-surface-elevated rounded-2xl p-4 flex flex-col items-center justify-center space-y-2 cursor-pointer active:scale-95 transition-transform"
        >
          <div className="w-10 h-10 rounded-full bg-accent-teal/20 flex items-center justify-center">
            <Activity className="text-accent-teal w-5 h-5" />
          </div>
          <span className="text-xs font-medium text-gray-300">My Score</span>
        </div>
        <div
          onClick={() => setCurrentView('lender')}
          className="bg-surface-elevated rounded-2xl p-4 flex flex-col items-center justify-center space-y-2 cursor-pointer active:scale-95 transition-transform"
        >
          <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
            <FileText className="text-blue-500 w-5 h-5" />
          </div>
          <span className="text-xs font-medium text-gray-300">Offers</span>
        </div>
        <div 
          onClick={() => setCurrentView('score')}
          className="bg-surface-elevated rounded-2xl p-4 flex flex-col items-center justify-center space-y-2 cursor-pointer active:scale-95 transition-transform"
        >
          <div className="w-10 h-10 rounded-full bg-orange-500/20 flex items-center justify-center">
            <PieChart className="text-orange-500 w-5 h-5" />
          </div>
          <span className="text-xs font-medium text-gray-300">SHAP Report</span>
        </div>
      </div>

      {/* Loan Offer Card */}
      {(scoreResult.eligibility === 'Approved' || scoreResult.eligibility === 'Conditional') ? (
        <div className="bg-surface-elevated rounded-card p-5 border border-gray-800 relative overflow-hidden shadow-lg">
          <div className="absolute top-0 left-0 w-1 h-full bg-accent-teal"></div>
          <div className="flex justify-between items-start">
            <div>
              <div className="text-accent-teal text-xs font-bold uppercase tracking-wider mb-1">Loan eligible</div>
              <div className="text-2xl font-bold text-white mb-2">{fmt(scoreResult.maxLoan)}</div>
              <div className="text-sm text-gray-400">{scoreResult.recommendedRate} · 24 months</div>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-400">EMI</div>
              <div className="text-lg font-semibold text-white">{fmt(scoreResult.emiMonthly)}<span className="text-xs font-normal text-gray-500">/mo</span></div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-surface-elevated rounded-card p-5 border border-red-500/30 text-center shadow-lg">
          <div className="text-red-400 font-bold mb-1">Not currently eligible</div>
          <p className="text-sm text-gray-400">Check your SHAP report for tips on improving your score.</p>
        </div>
      )}

      {/* CTA */}
      {(scoreResult.eligibility === 'Approved' || scoreResult.eligibility === 'Conditional') && (
        <button
          onClick={() => setCurrentView('lender')}
          className="w-full bg-accent-teal text-bg font-bold py-4 rounded-pill shadow-[0_0_20px_rgba(0,191,165,0.3)] mt-2 active:scale-95 transition-transform"
        >
          View Offers
        </button>
      )}
    </div>
  );
};

export default Landing;
