import React, { useState } from 'react';
import { useAppContext } from '../AppContext';

const Onboarding = () => {
  const { borrower, setBorrower, setCurrentView } = useAppContext();
  const [errors, setErrors] = useState({});

  const occupations = [
    { id: 'Salaried', icon: '💼', label: 'Salaried' },
    { id: 'Kirana Owner', icon: '🏪', label: 'Kirana Owner' },
    { id: 'Gig Worker', icon: '🛵', label: 'Gig Worker' },
    { id: 'Self-Employed', icon: '🔧', label: 'Self-Employed' },
    { id: 'Daily Wage', icon: '👷', label: 'Daily Wage' },
    { id: 'Farmer', icon: '🌾', label: 'Farmer' },
  ];

  const handleSubmit = () => {
    const newErrors = {};
    if (!borrower.name) newErrors.name = 'Name is required';
    if (!borrower.phone || borrower.phone.length < 10) newErrors.phone = 'Valid mobile is required';
    if (!borrower.aadhaar || borrower.aadhaar.length < 4) newErrors.aadhaar = 'Valid Aadhaar last 4 is required';
    if (!borrower.occupation) newErrors.occupation = 'Please select an occupation';
    if (!borrower.monthlyIncome) newErrors.monthlyIncome = 'Required';
    if (!borrower.loanAmount) newErrors.loanAmount = 'Required';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
    } else {
      setErrors({});
      setCurrentView('consent');
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumSignificantDigits: 3 }).format(value);
  };

  return (
    <div className="flex flex-col h-full flex-grow relative pb-20">
      <div className="pt-4 pb-6">
        <h2 className="text-2xl font-bold">Personal Details</h2>
        <p className="text-gray-400 text-sm mt-1">Tell us a bit about yourself</p>
      </div>

      <div className="space-y-6 flex-grow overflow-y-auto scrollbar-hide pb-24">
        {/* Basic Details */}
        <div className="space-y-4">
          <div>
            <input
              type="text"
              placeholder="Full Name"
              value={borrower.name || ''}
              onChange={(e) => { setBorrower({...borrower, name: e.target.value}); setErrors({...errors, name: null}); }}
              className={`w-full bg-surface h-14 px-4 rounded-2xl border ${errors.name ? 'border-red-500' : 'border-transparent focus:border-accent-teal'} outline-none transition-colors text-white`}
            />
            {errors.name && <p className="text-red-500 text-xs mt-1 ml-2">{errors.name}</p>}
          </div>

          <div>
            <div className={`flex bg-surface h-14 rounded-2xl items-center border ${errors.phone ? 'border-red-500' : 'border-transparent focus-within:border-accent-teal'} transition-colors`}>
              <div className="bg-surface-elevated text-gray-300 px-3 py-1 ml-2 rounded-pill text-sm font-medium">
                +91
              </div>
              <input
                type="tel"
                placeholder="Mobile Number"
                maxLength={10}
                value={borrower.phone || ''}
                onChange={(e) => { setBorrower({...borrower, phone: e.target.value}); setErrors({...errors, phone: null}); }}
                className="w-full bg-transparent h-full px-3 outline-none text-white"
              />
            </div>
            {errors.phone && <p className="text-red-500 text-xs mt-1 ml-2">{errors.phone}</p>}
          </div>

          <div>
            <input
              type="password"
              placeholder="Aadhaar Last 4 Digits"
              maxLength={4}
              value={borrower.aadhaar || ''}
              onChange={(e) => { setBorrower({...borrower, aadhaar: e.target.value}); setErrors({...errors, aadhaar: null}); }}
              className={`w-full bg-surface h-14 px-4 rounded-2xl border ${errors.aadhaar ? 'border-red-500' : 'border-transparent focus:border-accent-teal'} outline-none transition-colors text-white tracking-[0.2em] font-mono`}
            />
            {errors.aadhaar && <p className="text-red-500 text-xs mt-1 ml-2">{errors.aadhaar}</p>}
          </div>
        </div>

        {/* Occupation Grid — grid-cols-2 mobile, grid-cols-3 md */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-3">Occupation</label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {occupations.map((occ) => (
              <button
                key={occ.id}
                onClick={() => { setBorrower({...borrower, occupation: occ.id}); setErrors({...errors, occupation: null}); }}
                className={`h-16 flex items-center px-4 rounded-2xl bg-surface transition-all active:scale-95 ${borrower.occupation === occ.id ? 'ring-2 ring-accent-teal bg-accent-teal/10' : 'border border-transparent'}`}
              >
                <span className="text-xl mr-3">{occ.icon}</span>
                <span className="text-sm font-medium text-left">{occ.label}</span>
              </button>
            ))}
          </div>
          {errors.occupation && <p className="text-red-500 text-xs mt-1 ml-2">{errors.occupation}</p>}
        </div>

        {/* Sliders */}
        <div className="space-y-6">
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-sm font-medium text-gray-300">Monthly Income</label>
              <span className="text-accent-teal font-semibold">{borrower.monthlyIncome ? formatCurrency(borrower.monthlyIncome) : '₹0'} / month</span>
            </div>
            <input
              type="range"
              min="5000"
              max="100000"
              step="1000"
              value={borrower.monthlyIncome || 5000}
              onChange={(e) => setBorrower({...borrower, monthlyIncome: Number(e.target.value)})}
              className="w-full h-2 bg-surface rounded-lg appearance-none cursor-pointer accent-accent-teal"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-sm font-medium text-gray-300">Loan Amount</label>
              <span className="text-accent-teal font-semibold">{borrower.loanAmount ? formatCurrency(borrower.loanAmount) : '₹0'}</span>
            </div>
            <input
              type="range"
              min="10000"
              max="1000000"
              step="10000"
              value={borrower.loanAmount || 10000}
              onChange={(e) => setBorrower({...borrower, loanAmount: Number(e.target.value)})}
              className="w-full h-2 bg-surface rounded-lg appearance-none cursor-pointer accent-accent-teal"
            />
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-bg pb-6 z-40">
        <button
          onClick={handleSubmit}
          className="w-full bg-accent-teal text-bg font-bold py-4 rounded-pill shadow-[0_0_20px_rgba(0,191,165,0.3)] active:scale-95 transition-transform"
        >
          Continue →
        </button>
      </div>
    </div>
  );
};

export default Onboarding;
