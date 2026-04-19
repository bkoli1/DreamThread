import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, Sparkles, Activity, CloudOff, X, Moon, Zap, Users, Trash2 } from 'lucide-react';

const API_URL = 'http://localhost:8000';

export function HistoryScreen() {
  const [dreams, setDreams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedDream, setSelectedDream] = useState<any>(null);

  useEffect(() => {
    fetch(`${API_URL}/dreams`)
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch');
        return res.json();
      })
      .then(data => {
        setDreams(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setError(true);
        setLoading(false);
      });
  }, []);

  const getAgentBadge = (type: string) => {
    switch (type) {
      case 'Freudian': return <Brain className="text-pink-400" size={10} />;
      case 'Jungian': return <Sparkles className="text-violet-400" size={10} />;
      case 'BioSocial': return <Activity className="text-blue-400" size={10} />;
      default: return null;
    }
  };

  const getAgentColor = (type: string) => {
    switch (type) {
      case 'Freudian': return 'bg-pink-400/20 text-pink-300 border-pink-400/30';
      case 'Jungian': return 'bg-violet-400/20 text-violet-300 border-violet-400/30';
      case 'BioSocial': return 'bg-blue-400/20 text-blue-300 border-blue-400/30';
      default: return 'bg-white/10 text-white/50 border-white/20';
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
        <p className="text-white/20 text-xs tracking-widest uppercase">Loading Archives</p>
      </div>
    );
  }

  return (
    <div className="p-6 pb-8">
      <h2 className="text-3xl font-light text-white/90 mb-2">Dream Archives</h2>
      <p className="text-white/30 text-sm mb-8">
        {dreams.length > 0 ? `${dreams.length} fragment${dreams.length > 1 ? 's' : ''} captured` : ''}
      </p>

      {error ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-24 text-center">
          <CloudOff size={40} className="text-white/10 mb-4" />
          <p className="text-white/30 text-sm mb-1">Could not reach the server</p>
          <p className="text-white/15 text-xs">Make sure the backend is running on port 8000</p>
        </motion.div>
      ) : dreams.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-20 h-20 rounded-full bg-white/[0.03] border border-white/10 flex items-center justify-center mb-6">
            <Sparkles size={28} className="text-white/15" />
          </div>
          <p className="text-white/40 text-sm mb-1">The archives are empty</p>
          <p className="text-white/20 text-xs">Capture your first dream fragment to begin</p>
        </motion.div>
      ) : (
        <div className="columns-2 gap-3 [column-fill:_balance]">
          {dreams.map((dream, idx) => (
            <motion.div
              key={dream.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.04 }}
              onClick={() => setSelectedDream(dream)}
              className="relative rounded-2xl overflow-hidden glass-card break-inside-avoid mb-3 cursor-pointer active:scale-[0.97] transition-transform"
            >
              {dream.image_url ? (
                <img src={`${API_URL}${dream.image_url}`} alt="" className="w-full aspect-[9/13] object-cover opacity-75" loading="lazy" />
              ) : (
                <div className="h-28 bg-gradient-to-br from-white/[0.03] to-white/[0.01] flex items-center justify-center">
                  <span className="text-[9px] text-white/15 uppercase tracking-widest">No image</span>
                </div>
              )}
              <div className="p-3 bg-black/50 backdrop-blur-md">
                {/* Title */}
                {dream.dream_title && (
                  <p className="text-[11px] text-white/80 font-medium mb-1.5 leading-tight">{dream.dream_title}</p>
                )}
                <div className="flex items-center justify-between mb-1.5">
                  {dream.selected_agent ? (
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[8px] uppercase tracking-tight font-medium ${getAgentColor(dream.selected_agent)}`}>
                      {getAgentBadge(dream.selected_agent)}
                      {dream.selected_agent}
                    </span>
                  ) : (
                    <span className="text-[8px] text-white/20 uppercase">Pending</span>
                  )}
                  <span className="text-[8px] text-white/15">
                    {new Date(dream.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                </div>
                <p className="text-[10px] text-white/40 line-clamp-2 leading-relaxed">{dream.transcript}</p>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedDream && (
          <DreamDetailModal 
            dream={selectedDream} 
            onClose={() => setSelectedDream(null)} 
            onDeleteSuccess={(id) => {
              setDreams(prev => prev.filter(d => d.id !== id));
              setSelectedDream(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function DreamDetailModal({ dream, onClose, onDeleteSuccess }: { dream: any, onClose: () => void, onDeleteSuccess: (id: number) => void }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }

    setIsDeleting(true);
    try {
      const res = await fetch(`${API_URL}/dreams/${dream.id}`, { method: 'DELETE' });
      if (res.ok) {
        onDeleteSuccess(dream.id);
      } else {
        console.error('Failed to delete dream');
        setIsDeleting(false);
        setConfirmDelete(false);
      }
    } catch (err) {
      console.error(err);
      setIsDeleting(false);
      setConfirmDelete(false);
    }
  };

  const selectedAnalysis = dream.analyses?.find((a: any) => a.agent_type === dream.selected_agent);
  const title = dream.dream_title || selectedAnalysis?.title || 'Untitled Vision';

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
      case 'Freudian': return <Brain size={12} />;
      case 'Jungian': return <Sparkles size={12} />;
      case 'BioSocial': return <Activity size={12} />;
      default: return null;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-md overflow-y-auto"
      onClick={onClose}
    >
      {/* Header Buttons Container - Fixed to viewport but constrained to mobile width */}
      <div className="fixed top-6 left-1/2 -translate-x-1/2 w-full max-w-md flex justify-between px-6 z-[210] pointer-events-none">
        <button 
          onClick={handleDelete} 
          className={`p-2 glass-button rounded-full pointer-events-auto transition-all ${confirmDelete ? 'bg-red-500/20 text-red-400 border-red-500/50' : 'text-white/60'}`}
          disabled={isDeleting}
        >
          {isDeleting ? (
            <div className="w-5 h-5 border-2 border-red-400/20 border-t-red-400 rounded-full animate-spin" />
          ) : confirmDelete ? (
            <Trash2 size={20} className="animate-pulse" />
          ) : (
            <Trash2 size={20} />
          )}
        </button>
        <button 
          onClick={(e) => { e.stopPropagation(); onClose(); }} 
          className="p-2 glass-button rounded-full pointer-events-auto"
        >
          <X size={20} className="text-white/60" />
        </button>
      </div>

      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ type: 'spring', damping: 25 }}
        className="max-w-md mx-auto min-h-screen"
        onClick={(e) => e.stopPropagation()}
      >

        {/* Hero Image */}
        {dream.image_url && (
          <div className="relative w-full aspect-[9/14] overflow-hidden">
            <img src={`${API_URL}${dream.image_url}`} alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/20" />
            {/* Title overlay */}
            <div className="absolute bottom-0 left-0 right-0 p-6">
              {dream.selected_agent && (
                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[9px] uppercase font-bold tracking-widest mb-3 ${getAgentColor(dream.selected_agent)}`}>
                  {getAgentIcon(dream.selected_agent)}
                  {dream.selected_agent}
                </span>
              )}
              <h2 className="text-2xl font-medium text-white leading-tight">{title}</h2>
              <p className="text-white/30 text-xs mt-1">
                {new Date(dream.created_at).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
              </p>
            </div>
          </div>
        )}

        <div className="p-6 space-y-6 pb-12">
          {/* Original Fragment */}
          <div className="glass-card p-5">
            <p className="text-[10px] uppercase tracking-widest text-white/25 mb-2">Original Fragment</p>
            <p className="text-sm text-white/60 italic leading-relaxed">"{dream.transcript}"</p>
          </div>

          {/* Context Sliders */}
          <div className="grid grid-cols-3 gap-3">
            <ContextPill icon={<Moon size={14} />} label="Sleep" value={dream.sleep_quality} />
            <ContextPill icon={<Zap size={14} />} label="Stress" value={dream.stress_level} />
            <ContextPill icon={<Users size={14} />} label="Social" value={dream.social_energy} />
          </div>

          {/* Selected Agent's Full Interpretation */}
          {selectedAnalysis && (
            <div className="glass-card p-5 border-l-[3px] border-l-primary">
              <p className="text-[10px] uppercase tracking-widest text-white/25 mb-3">
                {dream.selected_agent} Interpretation
              </p>
              <p className="text-[13px] text-white/60 leading-relaxed whitespace-pre-line">
                {selectedAnalysis.content}
              </p>
            </div>
          )}

          {/* Other Agents (collapsed) */}
          {dream.analyses?.filter((a: any) => a.agent_type !== dream.selected_agent).length > 0 && (
            <div>
              <p className="text-[10px] uppercase tracking-widest text-white/20 mb-3 px-1">Other Perspectives</p>
              <div className="space-y-3">
                {dream.analyses
                  .filter((a: any) => a.agent_type !== dream.selected_agent)
                  .map((a: any) => (
                    <div key={a.agent_type} className="glass-card p-4">
                      <div className="flex items-center gap-2 mb-2">
                        {getAgentIcon(a.agent_type)}
                        <span className="text-xs text-white/40 font-medium">{a.agent_type}</span>
                        {a.title && <span className="text-[9px] text-white/20 ml-auto italic">"{a.title}"</span>}
                      </div>
                      <p className="text-[12px] text-white/35 leading-relaxed line-clamp-3">{a.content}</p>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

function ContextPill({ icon, label, value }: { icon: React.ReactNode, label: string, value: number }) {
  return (
    <div className="glass-card p-3 text-center">
      <div className="flex items-center justify-center gap-1 text-white/30 mb-1">
        {icon}
      </div>
      <span className="text-lg font-light text-white/80 tabular-nums">{value}</span>
      <p className="text-[8px] uppercase tracking-widest text-white/20 mt-0.5">{label}</p>
    </div>
  );
}
