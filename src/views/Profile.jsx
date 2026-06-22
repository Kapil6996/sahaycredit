import React from 'react';
import { User, ShieldCheck, MapPin, Briefcase, CreditCard } from 'lucide-react';
import { useAppContext } from '../AppContext';

const Profile = () => {
  const { borrower } = useAppContext();

  // If no borrower name, they haven't filled onboarding
  const hasProfile = !!borrower.name;

  return (
    <div className="flex flex-col h-full space-y-6 pt-4 pb-24 overflow-y-auto scrollbar-hide -mx-4 px-4">
      <h2 className="text-2xl font-bold">Profile</h2>
      
      {hasProfile ? (
        <div className="space-y-4">
          <div className="bg-surface rounded-2xl p-5 border border-gray-800 flex items-center space-x-4">
            <div className="w-14 h-14 bg-accent-teal/20 rounded-full flex items-center justify-center text-accent-teal font-bold text-xl">
              {borrower.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="text-white font-bold text-lg">{borrower.name}</div>
              <div className="text-gray-400 text-sm">+91 {borrower.phone}</div>
            </div>
          </div>

          <div className="bg-surface rounded-2xl p-5 border border-gray-800 space-y-4">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">Personal Details</h3>
            
            <div className="flex items-center space-x-3 text-sm">
              <Briefcase size={16} className="text-gray-500" />
              <span className="text-gray-300">{borrower.occupation || 'Not provided'}</span>
            </div>
            <div className="flex items-center space-x-3 text-sm">
              <CreditCard size={16} className="text-gray-500" />
              <span className="text-gray-300">Income: ₹{borrower.monthlyIncome?.toLocaleString('en-IN') || 0}/mo</span>
            </div>
            <div className="flex items-center space-x-3 text-sm">
              <ShieldCheck size={16} className="text-gray-500" />
              <span className="text-gray-300">Aadhaar (Last 4): •••• {borrower.aadhaar}</span>
            </div>
          </div>

          <div className="bg-surface rounded-2xl p-5 border border-gray-800 space-y-3">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">App Settings</h3>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-300">Language</span>
              <span className="text-accent-teal font-medium">English</span>
            </div>
            <div className="flex justify-between items-center text-sm border-t border-gray-800 pt-3">
              <span className="text-gray-300">Version</span>
              <span className="text-gray-500">1.0.0</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-64 text-center space-y-4 mt-10">
          <div className="w-16 h-16 bg-surface-elevated rounded-full flex items-center justify-center">
            <User size={32} className="text-gray-500" />
          </div>
          <div>
            <h3 className="text-white font-semibold">No Profile Found</h3>
            <p className="text-gray-400 text-sm mt-1">Complete your eligibility check to build your profile.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
