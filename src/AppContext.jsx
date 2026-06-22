import React, { createContext, useState, useContext } from 'react';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [currentView, setCurrentView] = useState('landing');
  const [borrower, setBorrower] = useState({
    name: '',
    phone: '',
    aadhaar: '',
    city: '',
    occupation: '',
    monthlyIncome: '',
    loanAmount: ''
  });
  const [consentGranted, setConsentGranted] = useState(false);
  const [consentToken, setConsentToken] = useState('');
  const [aaData, setAaData] = useState({
    upi: null,
    telecom: null,
    geoStability: null,
    gst: null
  });
  // Encrypted AA data blob — the encrypted version is what would be persisted
  // or transmitted; the plaintext in aaData is transient in-memory only.
  const [aaEncrypted, setAaEncrypted] = useState(null);
  const [psychometricAnswers, setPsychometricAnswers] = useState([]);
  const [onnxSession, setOnnxSession] = useState(null);
  // Flag set when ONNX model fails to load (dev environment / placeholder file)
  const [onnxFailed, setOnnxFailed] = useState(false);
  const [scoreResult, setScoreResult] = useState({
    score: null,
    confidenceBand: '',
    eligibility: '',
    recommendedRate: '',
    maxLoan: '',
    emiMonthly: '',
    shapFactors: [],
    signalCount: 0,
    auditId: ''
  });

  const value = {
    currentView, setCurrentView,
    borrower, setBorrower,
    consentGranted, setConsentGranted,
    consentToken, setConsentToken,
    aaData, setAaData,
    aaEncrypted, setAaEncrypted,
    psychometricAnswers, setPsychometricAnswers,
    onnxSession, setOnnxSession,
    onnxFailed, setOnnxFailed,
    scoreResult, setScoreResult
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);
