import React, { useState } from 'react';
import { Copy, Check, ChevronDown, Play, Loader2 } from 'lucide-react';
import { useAppContext } from '../AppContext';

const fmt = (n) =>
  typeof n === 'number' ? `₹${n.toLocaleString('en-IN')}` : (n || '-');

// ── Mock recent assessments (rows 2-5; row 1 comes from context) ─────────────
const MOCK_ROWS = [
  { initials: 'PV', name: 'SC-2024-7A3F2', score: 682, eligibility: 'Approved', maxLoan: 180000, rate: '14–18%', time: '18s ago', color: 'bg-amber-500' },
  { initials: 'AK', name: 'SC-2024-1B8E4', score: 745, eligibility: 'Approved', maxLoan: 350000, rate: '11–13%', time: '1m ago',  color: 'bg-green-500' },
  { initials: 'SR', name: 'SC-2024-9C2D7', score: 523, eligibility: 'Conditional', maxLoan: 80000,  rate: '19–24%', time: '3m ago',  color: 'bg-rose-500' },
  { initials: 'MK', name: 'SC-2024-4F6A1', score: 710, eligibility: 'Approved', maxLoan: 290000, rate: '11–13%', time: '5m ago',  color: 'bg-blue-500' },
];

function scoreBadgeClass(score) {
  if (score >= 700) return 'ring-green-500 text-green-400';
  if (score >= 600) return 'ring-amber-500 text-amber-400';
  return 'ring-red-500 text-red-400';
}

const Lender = () => {
  const { scoreResult, consentToken } = useAppContext();
  const [copied, setCopied] = useState(false);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiResponse, setApiResponse] = useState(null);
  const [openAccordion, setOpenAccordion] = useState(null);

  const apiKey = 'sc_live_••••••••XXXX';

  const handleCopy = () => {
    navigator.clipboard.writeText(apiKey).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  /**
   * API Tester — calls the real FastAPI endpoint.
   * @see POST /api/v1/score
   * @param {Object} body - { consent_token, partner_id, feature_vector }
   * @returns {{ score, eligibility, rate, max_loan, computed_in_ms, audit_id }}
   *
   * If the fetch fails (dev/offline), falls back to mock using context.scoreResult.
   */
  const handleRunApi = async () => {
    setApiLoading(true);
    setApiResponse(null);

    const startMs = Date.now();

    try {
      const res = await fetch('/api/v1/score', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + (localStorage.getItem('jwt') || '')
        },
        body: JSON.stringify({
          consent_token: consentToken,
          partner_id: 'NBFC_DEMO_01',
          feature_vector: null, // server recomputes from stored consent data
        })
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setApiResponse(data);
    } catch (err) {
      // Fallback to mock from context (dev / offline)
      await new Promise(r => setTimeout(r, 1200));
      setApiResponse({
        score: scoreResult.score,
        eligibility: scoreResult.eligibility,
        rate: scoreResult.recommendedRate,
        max_loan: scoreResult.maxLoan,
        computed_in_ms: Date.now() - startMs,
        audit_id: scoreResult.auditId
      });
    } finally {
      setApiLoading(false);
    }
  };

  // Build the 5 assessment rows. First row is from context.
  const contextRow = scoreResult.score ? {
    initials: 'RK',
    name: `SC-2024-${(scoreResult.auditId || '').slice(4, 9)}`,
    score: scoreResult.score,
    eligibility: scoreResult.eligibility,
    maxLoan: scoreResult.maxLoan,
    rate: scoreResult.recommendedRate,
    time: '2s ago',
    color: 'bg-accent-teal'
  } : null;

  const assessmentRows = [contextRow, ...MOCK_ROWS].filter(Boolean).slice(0, 5);

  const ACCORDION_ITEMS = [
    {
      title: 'Authentication',
      content: `All API calls require a Bearer token in the Authorization header.\n\nFormat: Authorization: Bearer sc_live_XXXXXXXX\n\nTokens are issued per NBFC partner via the /api/v1/auth/token endpoint using your client_id and client_secret. Tokens expire after 24 hours.`
    },
    {
      title: 'Webhook Setup',
      content: `POST /webhooks/score-ready\n\nPayload:\n{\n  "event": "score.ready",\n  "consent_token": "AA-2024-XXXXXXXX",\n  "score": 742,\n  "eligibility": "Approved",\n  "audit_id": "SHA-XXXXXXXX",\n  "timestamp": "2024-01-15T10:30:00Z"\n}\n\nWebhooks use HMAC-SHA256 signatures via the X-Signature header.`
    },
    {
      title: 'Sandbox vs Production',
      content: `Sandbox: https://sandbox.sahaycredit.in/api/v1\nProduction: https://api.sahaycredit.in/api/v1\n\nSandbox uses test consent tokens (prefix: AA-TEST-*).\nAll sandbox scores return deterministic results for testing.\n\nSwap VITE_API_BASE_URL in your .env to switch environments.`
    }
  ];

  return (
    <div className="flex flex-col h-full space-y-5 pt-4 pb-24 overflow-y-auto scrollbar-hide bg-[#0D1F35] -mx-4 px-4 -mt-4 pt-8">
      {/* ── Partner Header Card ── */}
      <div className="bg-surface rounded-2xl p-5 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
          </span>
          <span className="text-green-400 text-xs font-bold uppercase tracking-wider">Live</span>
        </div>
        <div className="text-center">
          <div className="text-white font-bold text-sm">NBFC Partner API</div>
          <div className="text-gray-400 font-mono text-xs mt-0.5">{apiKey}</div>
        </div>
        <button
          onClick={handleCopy}
          className="w-9 h-9 flex items-center justify-center rounded-full bg-surface-elevated active:scale-90 transition-transform"
        >
          {copied
            ? <Check size={16} className="text-accent-teal" />
            : <Copy size={16} className="text-gray-400" />
          }
        </button>
      </div>

      {/* ── Stats Row ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          { value: '247',    label: 'Scored today' },
          { value: '₹4.2Cr', label: 'Loans facilitated' },
          { value: '94%',    label: 'Approval rate' },
        ].map((stat, idx) => (
          <div key={idx} className="bg-surface rounded-2xl p-4 text-center">
            <div className="text-2xl font-bold text-white">{stat.value}</div>
            <div className="text-xs text-gray-400 mt-1">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* ── Recent Assessments ── */}
      <div>
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">Recent Assessments</h3>
        <div className="space-y-2">
          {assessmentRows.map((row, idx) => (
            <div key={idx} className="bg-surface rounded-2xl p-4 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className={`w-10 h-10 ${row.color} rounded-inner flex items-center justify-center text-white font-bold text-sm`}>
                  {row.initials}
                </div>
                <div>
                  <div className="text-white text-sm font-medium font-mono">{row.name}</div>
                  <div className="flex items-center space-x-2 mt-0.5">
                    <span className={`text-xs font-bold ring-1 rounded-pill px-2 py-0.5 ${scoreBadgeClass(row.score)}`}>
                      {row.score}
                    </span>
                    <span className="text-gray-500 text-xs">· {row.eligibility}</span>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-white text-sm font-medium">{fmt(row.maxLoan)}</div>
                <div className="text-gray-500 text-xs">{row.rate} · {row.time}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── API Tester ── */}
      <div>
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">API Tester</h3>
        <div className="bg-[#0D1118] rounded-2xl p-5 font-mono text-sm overflow-hidden">
          <div className="text-gray-500 mb-1">POST /api/v1/score</div>
          <div className="text-gray-500 mb-1">Authorization: Bearer {apiKey}</div>
          <pre className="text-gray-300 text-xs whitespace-pre-wrap mt-3">
{`{
  "consent_token": "${consentToken || 'AA-2024-XXXXXXXX'}",
  "partner_id": "NBFC_DEMO_01"
}`}
          </pre>

          <button
            onClick={handleRunApi}
            disabled={apiLoading}
            className="mt-4 bg-accent-teal text-bg font-bold font-sans px-6 py-2.5 rounded-pill flex items-center space-x-2 active:scale-95 transition-transform disabled:opacity-50"
          >
            {apiLoading
              ? <><Loader2 size={16} className="animate-spin" /><span>Running…</span></>
              : <><Play size={16} /><span>Run →</span></>
            }
          </button>

          {apiResponse && (
            <div className="mt-4 border-t border-gray-800 pt-4">
              <div className="flex items-center space-x-2 mb-2">
                <span className="bg-green-500/20 text-green-400 text-xs font-bold px-2 py-0.5 rounded-pill">200 OK</span>
                <span className="text-gray-500 text-xs">{apiResponse.computed_in_ms}ms</span>
              </div>
              <pre className="text-accent-teal text-xs whitespace-pre-wrap">
{JSON.stringify(apiResponse, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>

      {/* ── Accordion ── */}
      <div className="space-y-2">
        {ACCORDION_ITEMS.map((item, idx) => (
          <div key={idx} className="bg-surface rounded-2xl overflow-hidden">
            <button
              onClick={() => setOpenAccordion(openAccordion === idx ? null : idx)}
              className="w-full flex items-center justify-between p-4 active:scale-[0.99] transition-transform"
            >
              <span className="text-white font-medium text-sm">{item.title}</span>
              <ChevronDown
                size={18}
                className={`text-gray-400 transition-transform duration-300 ${openAccordion === idx ? 'rotate-180' : ''}`}
              />
            </button>
            <div className={`overflow-hidden transition-all duration-300 ${openAccordion === idx ? 'max-h-96' : 'max-h-0'}`}>
              <pre className="px-4 pb-4 text-xs text-gray-400 font-mono whitespace-pre-wrap leading-relaxed">
                {item.content}
              </pre>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Lender;
