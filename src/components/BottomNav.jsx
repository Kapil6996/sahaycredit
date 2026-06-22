import React from 'react';
import { Home, FileText, Plus, PieChart, User } from 'lucide-react';
import { useAppContext } from '../AppContext';

const BottomNav = () => {
  const { currentView, setCurrentView } = useAppContext();

  const navItems = [
    { id: 'landing', icon: Home, label: 'Home' },
    { id: 'lender', icon: FileText, label: 'Lender' },
    { id: 'fab', icon: Plus, label: 'Apply', isFab: true },
    { id: 'score', icon: PieChart, label: 'Score' },
    { id: 'profile', icon: User, label: 'Profile' }
  ];

  const handleNav = (id) => {
    if (id === 'fab') {
      setCurrentView('onboarding');
    } else {
      setCurrentView(id);
    }
  };

  return (
    <div className="fixed bottom-0 w-full bg-surface-elevated rounded-t-card shadow-[0_-4px_15px_rgba(0,0,0,0.3)] z-50">
      <div className="flex justify-around items-center h-20 px-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          
          if (item.isFab) {
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className="relative -top-5 flex items-center justify-center w-16 h-16 bg-accent-teal rounded-full shadow-[0_0_15px_rgba(0,191,165,0.4)]"
              >
                <Icon size={32} color="#111318" />
              </button>
            );
          }

          return (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className="flex flex-col items-center justify-center w-12"
            >
              <div className={`p-2 rounded-full transition-colors duration-300 ${isActive ? 'bg-accent-teal/20' : 'bg-transparent'}`}>
                <Icon size={24} className={isActive ? 'text-accent-teal' : 'text-gray-400'} />
              </div>
              <span className={`text-[10px] mt-1 ${isActive ? 'text-accent-teal font-medium' : 'text-gray-400'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default BottomNav;
