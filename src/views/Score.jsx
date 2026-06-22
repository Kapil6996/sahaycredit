import React, { useEffect, useState, useRef, useCallback } from 'react';
import { TrendingUp, TrendingDown, ChevronDown, ChevronUp, Download, Share2, ArrowRight, Zap, Link, UserPlus } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { useAppContext } from '../AppContext';

// ── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n) =>
  typeof n === 'number' ? `₹${n.toLocaleString('en-IN')}` : (n || '-');

function scoreLabel(s) {
  if (s >= 750) return { text: 'Excellent', color: 'text-green-400', bg: 'bg-green-400/15 border border-green-400/30' };
  if (s >= 650) return { text: 'Good',      color: 'text-accent-teal', bg: 'bg-accent-teal/15 border border-accent-teal/30' };
  if (s >= 550) return { text: 'Fair',      color: 'text-amber-400', bg: 'bg-amber-400/15 border border-amber-400/30' };
  return              { text: 'Poor',      color: 'text-red-400',   bg: 'bg-red-400/15 border border-red-400/30' };
}

function arcColor(s) {
  if (s >= 750) return '#22c55e';
  if (s >= 650) return '#00BFA5';
  if (s >= 550) return '#fbbf24';
  return '#f87171';
}

// ── Score Arc (SVG 180° speedometer) ─────────────────────────────────────────

const ARC_RADIUS    = 80;
const ARC_STROKE    = 14;
const ARC_CX        = 100;
const ARC_CY        = 100;
const MIN_SCORE     = 300;
const MAX_SCORE     = 900;

function describeArc(cx, cy, r, startAngle, endAngle) {
  const rad = (deg) => (deg * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad(startAngle));
  const y1 = cy + r * Math.sin(rad(startAngle));
  const x2 = cx + r * Math.cos(rad(endAngle));
  const y2 = cy + r * Math.sin(rad(endAngle));
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`;
}

const ScoreArc = ({ score }) => {
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    let start = null;
    const duration = 1500;
    const step = (ts) => {
      if (!start) start = ts;
      const t = Math.min((ts - start) / duration, 1);
      // Ease-out cubic
      const ease = 1 - Math.pow(1 - t, 3);
      setAnimatedScore(Math.round(ease * score));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [score]);

  const fraction   = Math.max(0, Math.min(1, (animatedScore - MIN_SCORE) / (MAX_SCORE - MIN_SCORE)));
  const bgPath     = describeArc(ARC_CX, ARC_CY, ARC_RADIUS, 180, 360);
  const endAngle   = 180 + fraction * 180;
  const fgPath     = fraction > 0 ? describeArc(ARC_CX, ARC_CY, ARC_RADIUS, 180, endAngle) : '';
  const color      = arcColor(animatedScore);
  const label      = scoreLabel(animatedScore);
  const confidence = score >= 700 ? '±15' : score >= 600 ? '±25' : '±40';

  return (
    <div className="flex flex-col items-center">
      <svg width="200" height="115" viewBox="0 0 200 115">
        {/* Background arc */}
        <path d={bgPath} stroke="#242830" strokeWidth={ARC_STROKE} fill="none" strokeLinecap="round" />
        {/* Filled arc */}
        {fraction > 0 && (
          <path d={fgPath} stroke={color} strokeWidth={ARC_STROKE} fill="none" strokeLinecap="round" />
        )}
        {/* Score text */}
        <text x={ARC_CX} y={ARC_CY - 8} textAnchor="middle" fill="white" fontSize="48" fontWeight="300" fontFamily="Inter, sans-serif">
          {animatedScore}
        </text>
      </svg>
      {/* Badge + confidence */}
      <div className={`px-4 py-1 rounded-pill text-sm font-semibold mt-1 ${label.bg} ${label.color}`}>
        {label.text}
      </div>
      <p className="text-[11px] text-gray-500 mt-2">{confidence} pts range · {score >= 700 ? 'high' : score >= 600 ? 'medium' : 'low'} confidence</p>
    </div>
  );
};


// ── Main Score View ──────────────────────────────────────────────────────────

const Score = () => {
  const { scoreResult, setCurrentView } = useAppContext();
  const [expandedIdx, setExpandedIdx] = useState(null);
  const [barsVisible, setBarsVisible] = useState(false);

  useEffect(() => {
    // Trigger bar slide-in animations after mount
    const t = setTimeout(() => setBarsVisible(true), 200);
    return () => clearTimeout(t);
  }, []);

  const posFactors = (scoreResult.shapFactors || []).filter(f => f.direction === 'positive');
  const negFactors = (scoreResult.shapFactors || []).filter(f => f.direction === 'negative');

  // Improvement nudges mapped to negative factors
  const NUDGES = [
    { key: 'UPI & Cash Flow',    icon: Link,     text: '3 more months UPI',     pts: 15 },
    { key: 'Telecom Regularity', icon: Zap,      text: 'Link GST',              pts: 40 },
    { key: 'Location Stability', icon: Zap,      text: 'Verify address',        pts: 20 },
    { key: 'Psychometric Profile',icon: Zap,     text: 'Retake assessment',      pts: 12 },
    { key: 'Occupation Type',    icon: Zap,      text: 'Upload employment docs', pts: 18 },
    { key: 'Income Level',       icon: UserPlus, text: 'Add co-applicant',       pts: 25 },
  ];

  const negNames = negFactors.map(f => f.name);
  const visibleNudges = NUDGES.filter(n => negNames.includes(n.key));
  // Always show "Link GST" if gst isn't already positive
  if (!visibleNudges.find(n => n.text === 'Link GST') && visibleNudges.length < 3) {
    visibleNudges.unshift({ key: 'gst', icon: Link, text: 'Link GST', pts: 40 });
  }

  const handleDownloadPDF = useCallback(() => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('SahayCredit Score Report', 20, 20);
    doc.setFontSize(10);
    doc.setTextColor(150);
    doc.text(`Audit ID: ${scoreResult.auditId}`, 20, 30);
    doc.setTextColor(0);
    doc.setFontSize(36);
    doc.text(`${scoreResult.score}`, 20, 55);
    doc.setFontSize(12);
    doc.text(`Eligibility: ${scoreResult.eligibility}`, 20, 65);
    doc.text(`Rate: ${scoreResult.recommendedRate}`, 20, 73);
    doc.text(`Max Loan: ${fmt(scoreResult.maxLoan)}`, 20, 81);
    doc.text(`Monthly EMI: ${fmt(scoreResult.emiMonthly)}`, 20, 89);
    doc.text(`Confidence: ${scoreResult.confidenceBand}`, 20, 97);

    doc.setFontSize(14);
    doc.text('Key Factors', 20, 115);
    doc.setFontSize(10);
    (scoreResult.shapFactors || []).forEach((f, i) => {
      const sign = f.ptContrib >= 0 ? '+' : '';
      doc.text(`${f.name}: ${sign}${f.ptContrib} pts`, 24, 125 + i * 8);
    });

    // Watermark
    doc.setFontSize(40);
    doc.setTextColor(230, 230, 230);
    doc.text(scoreResult.auditId, 50, 200, { angle: 35 });

    doc.save(`SahayCredit-${scoreResult.auditId}.pdf`);
  }, [scoreResult]);

  const maxImpact = Math.max(...(scoreResult.shapFactors || []).map(f => f.impact), 0.01);

  return (
    <div className="flex flex-col h-full space-y-6 pt-4 pb-24 overflow-y-auto scrollbar-hide">

      {/* ── SECTION 1 — Score Arc ── */}
      <div className="bg-surface-elevated p-6 rounded-card shadow-[0_0_40px_rgba(0,191,165,0.1)]">
        <div className="text-center mb-2">
          <h2 className="text-xl font-bold text-white">Your Sahay Score</h2>
          <p className="text-gray-500 text-xs mt-1">Based on {scoreResult.signalCount || 0} alternative-data signals</p>
        </div>
        <ScoreArc score={scoreResult.score || 0} />
      </div>

      {/* ── SECTION 2 — Loan Offer Card ── */}
      {(scoreResult.eligibility === 'Approved' || scoreResult.eligibility === 'Conditional') && (
        <div className="bg-gradient-to-r from-pink-400 to-rose-500 rounded-2xl p-5 flex justify-between items-center shadow-lg">
          <div>
            <div className="text-white/80 text-xs font-semibold uppercase tracking-wider mb-1">Loan Offer</div>
            <div className="text-white text-[28px] font-bold leading-tight">{fmt(scoreResult.maxLoan)}</div>
            <div className="text-white/70 text-sm mt-1">{scoreResult.recommendedRate} · 24 months</div>
          </div>
          <button
            onClick={() => setCurrentView('lender')}
            className="bg-white text-rose-500 font-bold px-5 py-2.5 rounded-pill flex items-center space-x-1.5 shadow-md active:scale-95 transition-transform"
          >
            <span>Apply</span>
            <ArrowRight size={16} />
          </button>
        </div>
      )}

      {/* ── SECTION 3 — SHAP Bars ── */}
      <div className="bg-surface-elevated p-6 rounded-card space-y-5">
        <h3 className="font-semibold text-lg text-white">What shaped your score</h3>

        {/* Positive factors */}
        {posFactors.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Positive</p>
            {posFactors.map((factor, idx) => {
              const barW = Math.max(8, (factor.impact / maxImpact) * 100);
              return (
                <div
                  key={factor.name}
                  className="transition-all duration-500"
                  style={{
                    opacity:    barsVisible ? 1 : 0,
                    transform:  barsVisible ? 'translateX(0)' : 'translateX(-30px)',
                    transitionDelay: `${idx * 100}ms`
                  }}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center space-x-2">
                      <TrendingUp size={14} className="text-accent-teal" />
                      <span className="text-sm text-gray-300">{factor.name}</span>
                    </div>
                    <span className="text-xs font-bold text-accent-teal">+{factor.ptContrib} pts</span>
                  </div>
                  <div className="w-full h-2 bg-surface rounded-full overflow-hidden">
                    <div
                      className="h-full bg-accent-teal rounded-full transition-all duration-700 ease-out"
                      style={{
                        width: barsVisible ? `${barW}%` : '0%',
                        transitionDelay: `${idx * 100 + 150}ms`
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Negative factors */}
        {negFactors.length > 0 && (
          <div className="space-y-3 mt-4">
            <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Needs improvement</p>
            {negFactors.map((factor, idx) => {
              const barW      = Math.max(8, (factor.impact / maxImpact) * 100);
              const isOpen    = expandedIdx === factor.name;
              const globalIdx = posFactors.length + idx;
              return (
                <div key={factor.name}>
                  <button
                    onClick={() => setExpandedIdx(isOpen ? null : factor.name)}
                    className="w-full text-left transition-all duration-500"
                    style={{
                      opacity:    barsVisible ? 1 : 0,
                      transform:  barsVisible ? 'translateX(0)' : 'translateX(-30px)',
                      transitionDelay: `${globalIdx * 100}ms`
                    }}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center space-x-2">
                        <TrendingDown size={14} className="text-rose-400" />
                        <span className="text-sm text-gray-300">{factor.name}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-bold text-rose-400">{factor.ptContrib} pts</span>
                        {isOpen
                          ? <ChevronUp   size={14} className="text-gray-500" />
                          : <ChevronDown size={14} className="text-gray-500" />
                        }
                      </div>
                    </div>
                    <div className="w-full h-2 bg-surface rounded-full overflow-hidden">
                      <div
                        className="h-full bg-rose-400 rounded-full transition-all duration-700 ease-out"
                        style={{
                          width: barsVisible ? `${barW}%` : '0%',
                          transitionDelay: `${globalIdx * 100 + 150}ms`
                        }}
                      />
                    </div>
                  </button>
                  {/* Expandable recommendation */}
                  <div className={`overflow-hidden transition-all duration-300 ${isOpen ? 'max-h-24 mt-2' : 'max-h-0'}`}>
                    <p className="text-xs text-gray-400 bg-surface p-3 rounded-inner border-l-2 border-rose-400">
                      {factor.recommendation}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── SECTION 4 — Improve Cards (horizontal scroll) ── */}
      {visibleNudges.length > 0 && (
        <div>
          <h3 className="font-semibold text-lg text-white mb-3 px-1">Improve your score</h3>
          <div className="flex overflow-x-auto snap-x snap-mandatory space-x-3 pb-2 -mx-1 px-1 scrollbar-hide">
            {visibleNudges.map((nudge, idx) => {
              const Icon = nudge.icon;
              return (
                <div
                  key={idx}
                  className="snap-center shrink-0 w-48 bg-surface-elevated border border-gray-800 rounded-2xl p-4 flex flex-col space-y-3"
                >
                  <div className="w-9 h-9 rounded-full bg-accent-teal/15 flex items-center justify-center">
                    <Icon size={18} className="text-accent-teal" />
                  </div>
                  <span className="text-sm font-medium text-gray-200">{nudge.text}</span>
                  <span className="text-accent-teal text-xs font-bold">+{nudge.pts} pts</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── SECTION 5 — Actions ── */}
      <div className="space-y-3 pt-2">
        <button
          onClick={handleDownloadPDF}
          className="w-full flex items-center justify-center space-x-2 border border-gray-700 text-gray-300 font-semibold py-3.5 rounded-pill active:scale-95 transition-transform"
        >
          <Download size={18} />
          <span>Download Score Report</span>
        </button>
        <button
          onClick={() => setCurrentView('lender')}
          className="w-full flex items-center justify-center space-x-2 bg-accent-teal text-bg font-bold py-3.5 rounded-pill shadow-[0_0_20px_rgba(0,191,165,0.3)] active:scale-95 transition-transform"
        >
          <Share2 size={18} />
          <span>Share with Lender</span>
        </button>
      </div>

      {/* ── Audit footer ── */}
      <div className="text-center text-[11px] text-gray-600 pb-4">
        Audit ID: <span className="font-mono">{scoreResult.auditId}</span>
      </div>
    </div>
  );
};

export default Score;
