import * as ort from 'onnxruntime-web';

// ── STEP A — Feature Extraction ──────────────────────────────────────────────
// Pure JS. Converts borrower profile, AA consent data, and psychometric answers
// into the 18-dimensional Float32Array the XGBoost ONNX model expects.
//
// Feature vector layout:
//   0  upiGranted          aaData.upi ? 1 : 0
//   1  telecomGranted      aaData.telecom ? 1 : 0
//   2  gstGranted          aaData.gst ? 1 : 0
//   3  geoGranted          aaData.geoStability ? 1 : 0
//   4  signalCount         sum of [0–3]
//   5  monthlyIncomeNorm   min(income / 100000, 1)
//   6  loanToIncomeRatio   min(loanAmount / (income * 24), 1)
//   7  occupationCode      mapped float 0–1
//   8  psychoQ1            answers[0].answerIndex / 3
//   9  psychoQ3            answers[2].answerIndex / 3
//  10  psychoQ7            answers[6].answerIndex / 3
//  11  psychoQ11           answers[10].answerIndex / 3
//  12  psychoQ13           answers[12].answerIndex / 3
//  13  psychoMeanAll       mean of all 15 (answerIndex/3)
//  14  rtQ1Norm            min(answers[0].responseTimeMs / 10000, 1)
//  15  rtMeanNorm          mean RT / 10000 clamped
//  16  rtStddevNorm        stddev RT / 10000 clamped
//  17  aaDataScore         weighted composite of AA consent flags

const OCCUPATION_CODES = {
  'Salaried': 1,
  'Kirana Owner': 0.85,
  'Self-Employed': 0.80,
  'Gig Worker': 0.70,
  'Daily Wage': 0.65,
  'Farmer': 0.72
};

/**
 * Extracts a normalised 18-dimensional feature vector from borrower context.
 * @param {Object} borrower  - { monthlyIncome, loanAmount, occupation, ... }
 * @param {Object} aaData    - { upi, telecom, geoStability, gst }
 * @param {Array}  psychometricAnswers - [{ questionId, answerIndex, responseTimeMs }]
 * @returns {Float32Array} 18-element feature vector
 */
export function extractFeatures(borrower, aaData, psychometricAnswers) {
  const features = new Float32Array(18);

  // AA consent binary flags (0–3)
  features[0] = aaData.upi ? 1 : 0;             // upiGranted
  features[1] = aaData.telecom ? 1 : 0;          // telecomGranted
  features[2] = aaData.gst ? 1 : 0;              // gstGranted
  features[3] = aaData.geoStability ? 1 : 0;     // geoGranted

  // Aggregate signal count
  features[4] = features[0] + features[1] + features[2] + features[3]; // signalCount

  // Income & loan normalisation
  const income = Number(borrower.monthlyIncome) || 0;
  const loan   = Number(borrower.loanAmount) || 0;
  features[5] = Math.min(income / 100000, 1);                          // monthlyIncomeNorm
  features[6] = income > 0 ? Math.min(loan / (income * 24), 1) : 1;   // loanToIncomeRatio

  // Occupation one-hot-ish code
  features[7] = OCCUPATION_CODES[borrower.occupation] ?? 0.5;          // occupationCode

  // Psychometric selected-answer indices (normalised 0–1, /3)
  const safeAnswer = (idx) =>
    psychometricAnswers[idx] ? psychometricAnswers[idx].answerIndex / 3 : 0.5;

  features[8]  = safeAnswer(0);   // psychoQ1
  features[9]  = safeAnswer(2);   // psychoQ3
  features[10] = safeAnswer(6);   // psychoQ7
  features[11] = safeAnswer(10);  // psychoQ11
  features[12] = safeAnswer(12);  // psychoQ13

  // Mean of all 15 answer indices / 3
  const allNorm = psychometricAnswers.map(a => a.answerIndex / 3);
  features[13] = allNorm.length > 0
    ? allNorm.reduce((s, v) => s + v, 0) / allNorm.length
    : 0.5; // psychoMeanAll

  // Response-time features
  const times = psychometricAnswers.map(a => a.responseTimeMs);

  features[14] = times.length > 0
    ? Math.min(times[0] / 10000, 1)
    : 0.5; // rtQ1Norm

  const meanRT = times.length > 0
    ? times.reduce((s, t) => s + t, 0) / times.length
    : 5000;
  features[15] = Math.min(meanRT / 10000, 1); // rtMeanNorm

  const variance = times.length > 0
    ? times.reduce((s, t) => s + Math.pow(t - meanRT, 2), 0) / times.length
    : 0;
  features[16] = Math.min(Math.sqrt(variance) / 10000, 1); // rtStddevNorm

  // Composite AA data score
  features[17] =
    features[0] * 0.4 +
    features[1] * 0.3 +
    features[3] * 0.2 +
    features[2] * 0.1; // aaDataScore

  return features;
}


// ── STEP B — ONNX Inference ──────────────────────────────────────────────────
// Runs the XGBoost model exported to ONNX via onnxruntime-web.
// Falls back to a deterministic JS-only scoring formula if the session is
// unavailable (e.g. dev environment with dummy/missing model file).

/**
 * Runs ONNX inference on the feature vector.
 * @param {ort.InferenceSession|null} session - Loaded ONNX session
 * @param {Float32Array} featureVector - 18-element feature vector
 * @returns {Promise<number>} Score in 300–900 range
 */
export async function runONNXInference(session, featureVector) {
  if (!session) {
    return fallbackScore(featureVector);
  }

  try {
    const tensor  = new ort.Tensor('float32', featureVector, [1, 18]);
    const feeds   = { input: tensor };
    const results = await session.run(feeds);
    const rawScore = results['output'].data[0]; // float32 in [0, 1]
    return Math.round(300 + rawScore * 600);    // 300–900 CIBIL-style
  } catch (err) {
    console.warn('ONNX inference failed, falling back to JS scorer:', err);
    return fallbackScore(featureVector);
  }
}

/**
 * Pure JS fallback scorer — feature-weighted formula (NOT random).
 * Used when /model/sahaycredit.onnx is not available.
 * @param {Float32Array} f - 18-element feature vector
 * @returns {number} Score in 300–900 range
 */
function fallbackScore(f) {
  const raw =
    f[0]  * 0.28 +    // upiGranted
    f[1]  * 0.18 +    // telecomGranted
    f[3]  * 0.12 +    // geoGranted
    f[13] * 0.22 +    // psychoMeanAll
    f[7]  * 0.12 +    // occupationCode
    f[5]  * 0.08;     // monthlyIncomeNorm
  return Math.round(300 + raw * 600);
}


// ── STEP C — SHAP Attribution (TreeSHAP approximation) ───────────────────────
// Pre-computed per-feature weights that approximate TreeSHAP values around a
// base value of 0.5.  Groups map onto the six user-facing explainability cards.

const SHAP_WEIGHTS = {
  'UPI & Cash Flow':      { index: [0, 1, 17],                         weight: [ 0.12,  0.09,  0.07] },
  'Telecom Regularity':   { index: [1],                                 weight: [ 0.08] },
  'Location Stability':   { index: [3],                                 weight: [ 0.06] },
  'Psychometric Profile': { index: [8, 9, 10, 11, 12, 13, 14, 15, 16], weight: [ 0.05,  0.04,  0.06,  0.05,  0.04,  0.03, -0.02, -0.01, -0.03] },
  'Occupation Type':      { index: [7],                                 weight: [ 0.10] },
  'Income Level':         { index: [5, 6],                              weight: [ 0.08, -0.05] },
};

const SHAP_RECOMMENDATIONS = {
  'UPI & Cash Flow':      'Link more bank accounts via AA to strengthen cash-flow signals.',
  'Telecom Regularity':   'Maintain regular bill payments to improve this factor.',
  'Location Stability':   'Consistent residential location improves trust signals.',
  'Psychometric Profile': 'Financial-planning habits can boost your profile score.',
  'Occupation Type':      'Formal employment documentation may improve this factor.',
  'Income Level':         'Higher verified income or lower loan-to-income ratio helps.',
};

/**
 * Computes approximate TreeSHAP attribution for 6 user-facing feature groups.
 * @param {Float32Array} featureVector - 18-element feature vector
 * @returns {Array<{ name, shapValue, direction, impact, ptContrib, recommendation }>}
 */
export function computeSHAP(featureVector) {
  const factors = Object.entries(SHAP_WEIGHTS).map(([name, { index, weight }]) => {
    const shapValue = index.reduce(
      (sum, featureIdx, i) => sum + featureVector[featureIdx] * weight[i],
      0
    );
    const direction = shapValue >= 0 ? 'positive' : 'negative';
    const impact    = Math.abs(shapValue);
    const ptContrib = Math.round(shapValue * 200);

    return {
      name,
      shapValue,
      direction,
      impact,
      ptContrib,
      recommendation: direction === 'negative' ? SHAP_RECOMMENDATIONS[name] : null
    };
  });

  // Sort descending by absolute impact
  factors.sort((a, b) => b.impact - a.impact);
  return factors;
}


// ── STEP D — Eligibility, Rate & Loan Offer ──────────────────────────────────

function eligibilityBand(score) {
  if (score >= 700) return { eligibility: 'Approved',      rate: '11–13%', rMid: 12   };
  if (score >= 600) return { eligibility: 'Approved',      rate: '14–18%', rMid: 16   };
  if (score >= 500) return { eligibility: 'Conditional',   rate: '19–24%', rMid: 21.5 };
  return              { eligibility: 'Not Eligible', rate: 'N/A',    rMid: 0    };
}

/**
 * Computes max loan and EMI using the PMT formula.
 * maxLoan = round((income * 24) * (score/900) / 10000) * 10000
 * EMI     = P * r(1+r)^n / ((1+r)^n - 1)  where n=24, r=rMid/12/100
 */
function computeLoan(borrower, score, rMidAnnual) {
  const income = Number(borrower.monthlyIncome) || 0;
  const maxLoan = Math.round((income * 24) * (score / 900) / 10000) * 10000;

  let emiMonthly = 0;
  if (rMidAnnual > 0 && maxLoan > 0) {
    const r = rMidAnnual / 12 / 100;        // monthly interest rate
    const n = 24;                             // tenure in months
    const rn = Math.pow(1 + r, n);
    emiMonthly = Math.round(maxLoan * (r * rn) / (rn - 1));
  }

  return { maxLoan, emiMonthly };
}


// ── STEP E — Audit Token ─────────────────────────────────────────────────────

function generateAuditId() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const hex = Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `SHA-${hex}`;
}


// ── STEP F — Fire-and-forget POST to FastAPI ─────────────────────────────────

/**
 * Persists score to backend (non-blocking).
 * @see POST /api/v1/score
 * @param {string} consentToken - AA consent artefact ID
 * @param {Float32Array} featureVector - 18-element feature vector (no PII)
 * @param {number} finalScore - Computed score 300–900
 * @param {string} auditId - Audit token
 * @returns {{ score, eligibility, rate, max_loan, computed_in_ms, audit_id }}
 *
 * Other endpoints:
 * @see POST /api/v1/consent → { consent_id, status, expires_at }
 * @see GET  /api/v1/health  → { status: 'ok', model_version, uptime_s }
 */
function postScoreToBackend(consentToken, featureVector, finalScore, auditId) {
  try {
    fetch('/api/v1/score', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + (localStorage.getItem('jwt') || '')
      },
      body: JSON.stringify({
        consent_token: consentToken,
        partner_id: 'NBFC_DEMO_01',
        feature_vector: Array.from(featureVector),
        score: finalScore,
        audit_id: auditId
      })
    }).catch(err => console.warn('Score POST failed (non-blocking):', err));
  } catch (err) {
    console.warn('Score POST failed (non-blocking):', err);
  }
}


// ── Main Orchestrator ────────────────────────────────────────────────────────
// Called by the Processing screen. Returns the full scoreResult object.

/**
 * Full client-side scoring pipeline.
 * 1. Extract 18-dim feature vector
 * 2. Run ONNX inference (or JS fallback)
 * 3. Compute TreeSHAP attribution
 * 4. Calculate eligibility, rate, loan, EMI
 * 5. Generate audit token
 * 6. Fire-and-forget POST to FastAPI
 *
 * @param {Object} ctx - { borrower, aaData, psychometricAnswers, onnxSession, consentToken }
 * @returns {Promise<Object>} scoreResult
 */
export async function computeScore({ borrower, aaData, psychometricAnswers, onnxSession, consentToken }) {
  // 1. Feature extraction
  const featureVector = extractFeatures(borrower, aaData, psychometricAnswers);

  // 2. ONNX inference
  const finalScore = await runONNXInference(onnxSession, featureVector);

  // 3. SHAP attribution
  const shapFactors = computeSHAP(featureVector);

  // 4. Eligibility, rate, loan
  const { eligibility, rate, rMid } = eligibilityBand(finalScore);
  const { maxLoan, emiMonthly }     = computeLoan(borrower, finalScore, rMid);

  const confidenceBand =
    finalScore >= 700 ? 'High' :
    finalScore >= 600 ? 'Medium' : 'Low';

  // 5. Audit token
  const auditId = generateAuditId();

  // 6. Assemble scoreResult
  const scoreResult = {
    score: finalScore,
    confidenceBand,
    eligibility,
    recommendedRate: rate,
    maxLoan,
    emiMonthly,
    shapFactors,
    signalCount: Math.round(featureVector[4]),
    auditId
  };

  // 7. Fire-and-forget POST to FastAPI
  postScoreToBackend(consentToken, featureVector, finalScore, auditId);

  return scoreResult;
}
