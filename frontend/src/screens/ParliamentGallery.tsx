import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Brain, Activity } from 'lucide-react';

const API_URL = 'http://localhost:8000';

export function ParliamentGallery({ dream, onNext }: { dream: any, onNext: (data: any) => void }) {
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSelect = async (agentType: string) => {
    if (isSubmitting) return;
    setSelectedAgent(agentType);
    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_URL}/dreams/${dream.id}/select-agent`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selected_agent: agentType }),
      });
      if (!response.ok) throw new Error('Failed to select agent');
      const updatedDream = await response.json();
      onNext({ dream: updatedDream });
    } catch (error) {
      console.error(error);
      // Fallback with placeholder image
      onNext({ 
        dream: { 
          ...dream, 
          selected_agent: agentType, 
          image_url: `https://picsum.photos/seed/${Date.now()}/720/1280` 
        } 
      });
    }
  };

  const agentConfig: Record<string, { icon: React.ReactNode, accent: string, borderColor: string }> = {
    Freudian: { 
      icon: <Brain className="text-pink-400" size={22} />, 
      accent: 'text-pink-400',
      borderColor: 'border-l-pink-400'
    },
    Jungian: { 
      icon: <Sparkles className="text-violet-400" size={22} />, 
      accent: 'text-violet-400',
      borderColor: 'border-l-violet-400'
    },
    BioSocial: { 
      icon: <Activity className="text-blue-400" size={22} />, 
      accent: 'text-blue-400',
      borderColor: 'border-l-blue-400'
    },
  };

  const analyses = dream.analyses || [];

  return (
    <div className="p-6 pb-8">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="mb-6"
      >
        <h2 className="text-2xl font-light text-white/90">The Inner Parliament</h2>
        <p className="text-sm text-white/40 mt-1">Three lenses on your fragment. Tap one to commit.</p>
      </motion.div>

      {analyses.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-12 h-12 border-2 border-primary/20 border-t-primary rounded-full animate-spin mb-4" />
          <p className="text-white/30 text-sm">The Parliament is assembling...</p>
        </div>
      ) : (
        <div className="space-y-5 overflow-y-auto max-h-[68vh] pr-1">
          {analyses.map((analysis: any, idx: number) => {
            const config = agentConfig[analysis.agent_type] || agentConfig.Freudian;
            const isSelected = selectedAgent === analysis.agent_type;
            return (
              <motion.div
                key={analysis.agent_type}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.12 }}
                onClick={() => handleSelect(analysis.agent_type)}
                className={`glass-card p-5 cursor-pointer transition-all duration-500 border-l-[3px] ${
                  isSelected 
                    ? `${config.borderColor} bg-white/10 ring-1 ring-white/10` 
                    : 'border-l-transparent hover:bg-white/[0.04] active:scale-[0.99]'
                }`}
              >
                <div className="flex items-center gap-3 mb-2">
                  {config.icon}
                  <h3 className={`text-base font-medium tracking-wide ${config.accent}`}>
                    {analysis.agent_type} Agent
                  </h3>
                </div>
                {analysis.title && (
                  <p className="text-white/80 font-medium text-sm mb-2 leading-tight">
                    "{analysis.title}"
                  </p>
                )}
                <p className="text-white/55 text-[13px] leading-relaxed">
                  {analysis.content}
                </p>
                <div className="mt-3 flex justify-end">
                  <span className="text-[9px] uppercase tracking-widest text-white/15">
                    {isSelected ? 'Selected' : 'Tap to select'}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {isSubmitting && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] flex items-center justify-center"
        >
          <div className="text-center px-8">
            <div className="w-16 h-16 border-4 border-primary/30 border-t-primary rounded-full animate-spin mx-auto mb-5" />
            <p className="text-primary font-medium tracking-widest uppercase text-xs mb-2">Generating Consensus Image</p>
            <p className="text-white/30 text-xs">9:16 lockscreen format</p>
          </div>
        </motion.div>
      )}
    </div>
  );
}
