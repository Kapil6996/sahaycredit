import React, { useState, useEffect } from 'react';
import { ShieldCheck, Check } from 'lucide-react';
import { useAppContext } from '../AppContext';
import { encryptAaData } from '../crypto';

/**
 * NOTE: In production this step calls the real AA SDK:
 *   import { AAClient } from '@sahaycredit/aa-sdk';
 *   const client = new AAClient({ consentId: consentToken });
 *   const data = await client.fetchData(['upi', 'telecom', 'gst']);
 *   // All decryption (AES-256-GCM) is performed on-device before any state update
 *
 * @see POST /api/v1/consent → { consent_id, status, expires_at }
 */

const Consent = () => {
  const { setConsentGranted, setConsentToken, setAaData, setAaEncrypted, setCurrentView } = useAppContext();
  const [step, setStep] = useState(1);
  const [toggles, setToggles] = useState({
    upi: false,
    telecom: false,
    location: false,
    gst: false
  });
  const [consentId, setConsentId] = useState('');
  const [fetchPhase, setFetchPhase] = useState(0);

  const fetchSteps = [
    'Connecting to AA Gateway ✓',
    'Fetching UPI ✓',
    'Fetching Telecom ✓',
    'Decrypting on device ✓',
    'Ready'
  ];

  const handleToggle = (key) => setToggles((prev) => ({ ...prev, [key]: !prev[key] }));

  const requiredMet = toggles.upi && toggles.telecom && toggles.location;

  const handleGrantConsent = () => {
    setConsentId(`AA-2024-${crypto.randomUUID().slice(0, 8).toUpperCase()}`);
    setStep(2);
  };

  const handleConfirm = () => {
    setStep(3);
  };

  useEffect(() => {
    if (step === 3) {
      if (fetchPhase < fetchSteps.length - 1) {
        const timer = setTimeout(() => {
          setFetchPhase((prev) => prev + 1);
        }, 750);
        return () => clearTimeout(timer);
      } else {
        const timer = setTimeout(async () => {
          const rawAaData = {
            upi: toggles.upi,
            telecom: toggles.telecom,
            geoStability: toggles.location,
            gst: toggles.gst
          };

          // AES-256-GCM encrypt AA data before it enters context.
          // The plaintext is held transiently in-memory only; the encrypted
          // blob is what would be persisted or audited.
          const encrypted = await encryptAaData(rawAaData);
          setAaEncrypted(encrypted);
          setAaData(rawAaData);

          setConsentGranted(true);
          setConsentToken(consentId);
          setCurrentView('questionnaire');
        }, 750);
        return () => clearTimeout(timer);
      }
    }
  }, [step, fetchPhase]);

  const ToggleItem = ({ id, title, subtitle, required, badge }) => (
    <div className="flex items-center justify-between bg-surface p-4 rounded-2xl mb-3">
      <div className="flex flex-col pr-4">
        <div className="flex items-center space-x-2">
          <span className="text-white font-medium">{title}</span>
          {badge && <span className="bg-accent-teal/20 text-accent-teal text-[10px] px-2 py-0.5 rounded-pill uppercase tracking-wider">{badge}</span>}
          {required && <span className="text-red-500 text-xs">*</span>}
        </div>
        <span className="text-gray-400 text-xs mt-1 leading-relaxed">{subtitle}</span>
      </div>
      <div
        onClick={() => handleToggle(id)}
        className={`w-12 h-7 flex items-center rounded-full p-1 cursor-pointer transition-colors ${toggles[id] ? 'bg-accent-teal' : 'bg-gray-600'}`}
      >
        <div className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform ${toggles[id] ? 'translate-x-5' : 'translate-x-0'}`}></div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full flex-grow relative pb-20">
      <div className="pt-4 pb-6">
        <h2 className="text-2xl font-bold">Data Consent</h2>
        <p className="text-gray-400 text-sm mt-1">Securely share your financial data</p>
      </div>

      <div className="flex-grow overflow-y-auto scrollbar-hide pb-24">
        {step === 1 && (
          <div>
            <ToggleItem
              id="upi"
              title="UPI & Bank Transactions"
              subtitle="Last 6 months via RBI AA"
              required
            />
            <ToggleItem
              id="telecom"
              title="Telecom Bill History"
              subtitle="Last 12 months via operator"
              required
            />
            <ToggleItem
              id="location"
              title="Location Stability"
              subtitle="On-device only — never uploaded"
              required
              badge="Private"
            />
            <ToggleItem
              id="gst"
              title="Merchant / GST Data"
              subtitle="Optional — boosts score ~40 pts"
            />

            <div className="mt-6 border-l-2 border-accent-teal pl-4 py-1">
              <div className="flex items-center space-x-2 text-accent-teal mb-1">
                <ShieldCheck size={16} />
                <span className="font-semibold text-sm">Security Note</span>
              </div>
              <p className="text-gray-400 text-xs">🔒 AES-256-GCM · RBI AA · Revocable</p>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="h-full flex flex-col justify-center">
            <div className="bg-surface-elevated p-6 rounded-card border border-gray-800 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-accent-teal to-blue-500"></div>
              <div className="flex justify-center mb-6">
                <div className="w-12 h-12 bg-accent-teal/10 rounded-full flex items-center justify-center">
                  <ShieldCheck className="text-accent-teal" size={24} />
                </div>
              </div>
              <h3 className="text-center text-lg font-bold mb-6">Consent Summary</h3>

              <div className="space-y-4 text-sm">
                <div className="flex justify-between border-b border-gray-800 pb-2">
                  <span className="text-gray-400">Consent ID</span>
                  <span className="font-mono text-white text-xs">{consentId}</span>
                </div>
                <div className="flex justify-between border-b border-gray-800 pb-2">
                  <span className="text-gray-400">Purpose</span>
                  <span className="font-medium text-white text-right">Credit assessment</span>
                </div>
                <div className="flex justify-between border-b border-gray-800 pb-2">
                  <span className="text-gray-400">Data Sources</span>
                  <span className="font-medium text-white text-right">UPI, Telecom{toggles.gst ? ', GST' : ''}</span>
                </div>
                <div className="flex justify-between border-b border-gray-800 pb-2">
                  <span className="text-gray-400">Validity</span>
                  <span className="font-medium text-white text-right">24 hours</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Revocable</span>
                  <span className="font-medium text-white text-right">Yes</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="h-full flex flex-col justify-center items-center space-y-8">
            <div className="relative w-24 h-24 flex items-center justify-center">
              <div className="absolute inset-0 border-4 border-surface-elevated rounded-full"></div>
              {fetchPhase < fetchSteps.length - 1 && (
                <div className="absolute inset-0 border-4 border-accent-teal rounded-full border-t-transparent animate-spin"></div>
              )}
              {fetchPhase === fetchSteps.length - 1 && (
                <Check className="text-accent-teal w-10 h-10" />
              )}
            </div>

            <div className="flex flex-col items-center space-y-3 w-full max-w-xs">
              {fetchSteps.map((text, idx) => (
                <div
                  key={idx}
                  className={`text-sm font-medium transition-all duration-500 flex items-center space-x-2 ${
                    idx === fetchPhase ? 'text-accent-teal scale-110' :
                    idx < fetchPhase ? 'text-gray-500' : 'text-transparent'
                  }`}
                >
                  <span>{text}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-bg pb-6 z-40">
        {step === 1 && (
          <button
            onClick={handleGrantConsent}
            disabled={!requiredMet}
            className={`w-full font-bold py-4 rounded-pill transition-all ${
              requiredMet
                ? 'bg-accent-teal text-bg shadow-[0_0_20px_rgba(0,191,165,0.3)] active:scale-95 cursor-pointer'
                : 'bg-surface-elevated text-gray-500 cursor-not-allowed'
            }`}
          >
            Grant Consent →
          </button>
        )}
        {step === 2 && (
          <div className="flex space-x-4">
            <button
              onClick={() => setStep(1)}
              className="w-1/3 bg-surface text-white font-bold py-4 rounded-pill border border-gray-700 active:scale-95 transition-transform"
            >
              ← Back
            </button>
            <button
              onClick={handleConfirm}
              className="flex-1 bg-accent-teal text-bg font-bold py-4 rounded-pill shadow-[0_0_20px_rgba(0,191,165,0.3)] active:scale-95 transition-transform flex items-center justify-center space-x-2"
            >
              <span>Confirm & Sign</span>
              <Check size={18} strokeWidth={3} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Consent;
