import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, Moon, Zap, Users, Loader2 } from 'lucide-react';

const API_URL = 'http://localhost:8000';

const BEDTIME_LABELS = [
  "8:00 PM", "8:30 PM", "9:00 PM", "9:30 PM", "10:00 PM", "10:30 PM", 
  "11:00 PM", "11:30 PM", "12:00 AM", "12:30 AM", "1:00 AM", "1:30 AM", 
  "2:00 AM", "2:30 AM", "3:00 AM"
];

export function ContextLoop({ transcript, onNext }: { transcript: string, onNext: (data: any) => void }) {
  const [stats, setStats] = useState({
    sleep_quality: 5,
    stress_level: 5,
    social_energy: 5,
    bedtimeIndex: 6 // 11:00 PM default
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setStatusMessage('Assembling the Parliament...');

    // Show progress messages while waiting for Ollama
    const messages = [
      'Assembling the Parliament...',
      'The Parliament is debating...',
      'Agents are analyzing your fragment...',
      'Weaving the narrative threads...',
    ];
    let msgIdx = 0;
    const msgInterval = setInterval(() => {
      msgIdx = (msgIdx + 1) % messages.length;
      setStatusMessage(messages[msgIdx]);
    }, 4000);

    try {
      const payloadStats = {
        sleep_quality: stats.sleep_quality,
        stress_level: stats.stress_level,
        social_energy: stats.social_energy,
        bedtime: BEDTIME_LABELS[stats.bedtimeIndex]
      };
      
      const response = await fetch(`${API_URL}/dreams`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript,
          ...payloadStats
        }),
      });
      clearInterval(msgInterval);
      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }
      const data = await response.json();
      onNext({ dream: data });
    } catch (error) {
      clearInterval(msgInterval);
      console.error('Parliament assembly failed:', error);
      // Generate offline fallback so the user isn't stuck
      onNext({
        dream: {
          id: Date.now(),
          transcript,
          sleep_quality: stats.sleep_quality,
          stress_level: stats.stress_level,
          social_energy: stats.social_energy,
          bedtime: BEDTIME_LABELS[stats.bedtimeIndex],
          selected_agent: null,
          image_url: null,
          created_at: new Date().toISOString(),
          analyses: [
            { agent_type: 'Freudian', content: `Your dream of "${transcript}" reveals a displacement of internal conflict. The ego is struggling to negotiate between primal desires and social constraints. This fragment masks a deeper, repressed longing.` },
            { agent_type: 'Jungian', content: `The imagery in "${transcript}" represents the Shadow archetype surfacing. Your subconscious is attempting individuation — integrating a fragmented part of the Self through mythic symbolism.` },
            { agent_type: 'BioSocial', content: `With stress at ${stats.stress_level}/10 and social energy at ${stats.social_energy}/10, this is a Social Threat Simulation. Your brain is rehearsing the Chapel Hill collegiate environment — from Davis Library to Franklin Street — as a survival scenario.` },
          ]
        }
      });
    }
  };

  return (
    <div className="p-8 pb-20">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h2 className="text-3xl font-light text-white/90 mb-2">How was your night?</h2>
        <p className="text-white/40 text-sm">These metrics tune the Inner Parliament's lenses.</p>
      </motion.div>

      {/* Fragment Preview */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15 }}
        className="glass-card p-4 mb-10"
      >
        <p className="text-[10px] uppercase tracking-widest text-white/30 mb-2">Your Fragment</p>
        <p className="text-sm text-white/60 italic leading-relaxed line-clamp-3">"{transcript}"</p>
      </motion.div>

      <div className="space-y-10">
        {/* Bedtime Slider uses dynamic labeling */}
        <motion.div 
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-3"
        >
          <div className="flex justify-between items-center px-1">
            <div className="flex items-center gap-2 text-white/70">
              <Moon size={18} />
              <span className="text-xs font-medium uppercase tracking-wider">Bedtime</span>
            </div>
            <span className="text-2xl font-light text-primary">{BEDTIME_LABELS[stats.bedtimeIndex]}</span>
          </div>
          <div className="relative">
            <input 
              type="range" 
              min="0" max="14" 
              value={stats.bedtimeIndex} 
              onChange={(e) => setStats({...stats, bedtimeIndex: parseInt(e.target.value)})}
              className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:shadow-[0_0_12px_rgba(139,92,246,0.5)] [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white/20"
            />
          </div>
          <div className="flex justify-between text-[9px] text-white/20 uppercase tracking-wider px-1">
            <span>Earlier</span>
            <span>Later</span>
          </div>
        </motion.div>

        <SliderItem 
          label="Sleep Quality" 
          icon={<Moon size={18} />} 
          value={stats.sleep_quality} 
          onChange={(v) => setStats({...stats, sleep_quality: v})}
          lowLabel="Restless"
          highLabel="Restorative"
        />
        <SliderItem 
          label="Stress Level" 
          icon={<Zap size={18} />} 
          value={stats.stress_level} 
          onChange={(v) => setStats({...stats, stress_level: v})}
          lowLabel="Calm"
          highLabel="Overwhelmed"
        />
        <SliderItem 
          label="Social Energy" 
          icon={<Users size={18} />} 
          value={stats.social_energy} 
          onChange={(v) => setStats({...stats, social_energy: v})}
          lowLabel="Withdrawn"
          highLabel="Connected"
        />
      </div>

      <motion.button
        whileTap={{ scale: 0.98 }}
        onClick={handleSubmit}
        disabled={isSubmitting}
        className="mt-14 w-full py-5 rounded-2xl bg-white/10 border border-white/20 text-white font-medium flex items-center justify-center gap-3 backdrop-blur-lg hover:bg-white/15 transition-all disabled:opacity-60"
      >
        {isSubmitting ? (
          <>
            <Loader2 size={20} className="animate-spin" />
            <span className="text-sm">{statusMessage}</span>
          </>
        ) : (
          <>
            Enter the Parliament
            <ChevronRight size={20} />
          </>
        )}
      </motion.button>
    </div>
  );
}

function SliderItem({ label, icon, value, onChange, lowLabel, highLabel }: { 
  label: string, icon: React.ReactNode, value: number, onChange: (v: number) => void,
  lowLabel: string, highLabel: string
}) {
  return (
    <motion.div 
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      className="space-y-3"
    >
      <div className="flex justify-between items-center px-1">
        <div className="flex items-center gap-2 text-white/70">
          {icon}
          <span className="text-xs font-medium uppercase tracking-wider">{label}</span>
        </div>
        <span className="text-2xl font-light text-primary tabular-nums">{value}</span>
      </div>
      <div className="relative">
        <input 
          type="range" 
          min="0" max="10" 
          value={value} 
          onChange={(e) => onChange(parseInt(e.target.value))}
          className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:shadow-[0_0_12px_rgba(139,92,246,0.5)] [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white/20"
        />
      </div>
      <div className="flex justify-between text-[9px] text-white/20 uppercase tracking-wider px-1">
        <span>{lowLabel}</span>
        <span>{highLabel}</span>
      </div>
    </motion.div>
  );
}
