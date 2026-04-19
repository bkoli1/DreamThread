import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Brain, Sparkles, Activity, Loader2 } from 'lucide-react';

const getAgentColor = (type: string) => {
  switch (type) {
    case 'Freudian': return 'bg-pink-400/20 text-pink-300 border-pink-400/30';
    case 'Jungian': return 'bg-violet-400/20 text-violet-300 border-violet-400/30';
    case 'BioSocial': return 'bg-blue-400/20 text-blue-300 border-blue-400/30';
    default: return 'bg-white/10 text-white/50 border-white/20';
  }
};

const getAgentIcon = (type: string) => {
  switch (type) {
    case 'Freudian': return <Brain size={14} />;
    case 'Jungian': return <Sparkles size={14} />;
    case 'BioSocial': return <Activity size={14} />;
    default: return null;
  }
};

export function RevealScreen({ dream, onFinish }: { dream: any, onFinish: () => void }) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [manifestingStartedAt] = useState(Date.now());

  // Find the selected analysis for the narrative
  const selectedAnalysis = dream.analyses?.find((a: any) => a.agent_type === dream.selected_agent);
  const title = dream.dream_title || selectedAnalysis?.title || 'The Vision Coalesced';

  return (
    <div className="relative min-h-[90vh] flex flex-col">
      {/* Background Image Container (9:16) */}
      <div className="absolute inset-0 z-0 bg-black flex items-center justify-center">
        {/* Loading/Error State */}
        {!imgLoaded && !imgError && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-4 z-10"
          >
            <Loader2 size={32} className="text-primary animate-spin" />
            <p className="text-white/40 text-xs tracking-widest uppercase font-medium animate-pulse">
              Manifesting Fragment...
            </p>
          </motion.div>
        )}

        {imgError && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="flex flex-col items-center gap-4 z-10 p-8 text-center"
          >
            <Sparkles size={32} className="text-white/20" />
            <p className="text-white/40 text-sm">The vision is currently unstable.</p>
            <button 
              onClick={() => { setImgError(false); setRetryCount(prev => prev + 1); }}
              className="px-6 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-full text-white text-xs font-medium transition-all"
            >
              Retry Manifestation
            </button>
          </motion.div>
        )}

        <div className="absolute inset-0 h-full w-full overflow-hidden">
          <motion.img 
            key={`${dream.image_url}-${retryCount}`}
            initial={{ scale: 1.1, opacity: 0 }}
            animate={{ scale: 1, opacity: (imgLoaded && !imgError) ? 1 : 0 }}
            transition={{ duration: 1.5 }}
            src={`http://localhost:8000${dream.image_url}?r=${retryCount}`} 
            alt="Consensus Dream Image"
            onLoad={() => {
              const elapsed = Date.now() - manifestingStartedAt;
              const delay = Math.max(0, 1500 - elapsed);
              setTimeout(() => setImgLoaded(true), delay);
            }}
            onError={() => {
              const elapsed = Date.now() - manifestingStartedAt;
              const delay = Math.max(0, 1500 - elapsed);
              setTimeout(() => {
                setImgError(true);
                setImgLoaded(false);
              }, delay);
            }}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-black/40" />
        </div>
      </div>

      {/* Overlays */}
      <div className="relative z-10 flex-1 flex flex-col justify-end p-6 pb-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-card p-6 backdrop-blur-3xl"
        >
          {/* Agent Badge */}
          <div className="flex items-center gap-2 mb-3">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] uppercase font-bold tracking-widest ${getAgentColor(dream.selected_agent)}`}>
              {getAgentIcon(dream.selected_agent)}
              {dream.selected_agent} Synthesis
            </span>
          </div>

          {/* Dynamic Title */}
          <h2 className="text-2xl font-medium text-white/95 mb-4 tracking-tight leading-tight">
            {title}
          </h2>
          
          {/* Original Fragment */}
          <p className="text-white/40 text-xs italic mb-4 line-clamp-2">
            "{dream.transcript}"
          </p>

          {/* Ground the Dream — primary action */}
          <button 
            onClick={onFinish}
            className="w-full py-4 bg-primary text-white rounded-2xl font-semibold flex items-center justify-center gap-2 shadow-lg shadow-primary/20 active:scale-[0.98] transition-transform"
          >
            <Check size={20} /> Ground the Dream
          </button>
        </motion.div>
      </div>
    </div>
  );
}
