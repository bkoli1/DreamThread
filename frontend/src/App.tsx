import React, { useState } from 'react';
import { PulseScreen } from './screens/PulseScreen';
import { ContextLoop } from './screens/ContextLoop';
import { ParliamentGallery } from './screens/ParliamentGallery';
import { RevealScreen } from './screens/RevealScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { Mic, History, User } from 'lucide-react';

export default function App() {
  const [screen, setScreen] = useState('pulse');
  const [currentTranscript, setCurrentTranscript] = useState<string>('');
  const [currentDream, setCurrentDream] = useState<any>(null);

  const navigateTo = (newScreen: string, data?: any) => {
    if (data?.transcript) setCurrentTranscript(data.transcript);
    if (data?.dream) setCurrentDream(data.dream);
    setScreen(newScreen);
  };

  return (
    <div className="flex flex-col h-screen max-w-md mx-auto relative overflow-hidden bg-background">
      {/* Content Area */}
      <main className="flex-1 overflow-y-auto scrolling-touch pb-28">
        {screen === 'pulse' && (
          <PulseScreen onNext={(data) => navigateTo('context', data)} />
        )}
        {screen === 'context' && (
          <ContextLoop 
            transcript={currentTranscript}
            onNext={(data) => navigateTo('parliament', data)} 
          />
        )}
        {screen === 'parliament' && currentDream && (
          <ParliamentGallery 
            dream={currentDream} 
            onNext={(data) => navigateTo('reveal', data)} 
          />
        )}
        {screen === 'reveal' && currentDream && (
          <RevealScreen 
            dream={currentDream} 
            onFinish={() => setScreen('history')}
          />
        )}
        {screen === 'history' && <HistoryScreen />}
        {screen === 'profile' && <ProfileScreen />}
      </main>

      {/* Navigation Bar — clamped to max-w-md to match content */}
      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[calc(100%-3rem)] max-w-[calc(28rem-3rem)] glass-card p-4 flex justify-around items-center z-50">
        <NavButton 
          active={screen === 'pulse'} 
          onClick={() => setScreen('pulse')} 
          icon={<Mic size={22} />} 
          label="Record"
        />
        <NavButton 
          active={screen === 'history'} 
          onClick={() => setScreen('history')} 
          icon={<History size={22} />} 
          label="Archive"
        />
        <NavButton 
          active={screen === 'profile'} 
          onClick={() => setScreen('profile')} 
          icon={<User size={22} />} 
          label="Psyche"
        />
      </nav>
    </div>
  );
}

function NavButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition-all duration-300 ${
        active 
          ? 'text-primary scale-105' 
          : 'text-gray-500 hover:text-gray-300'
      }`}
    >
      {icon}
      <span className="text-[9px] uppercase tracking-widest font-medium">{label}</span>
    </button>
  );
}
