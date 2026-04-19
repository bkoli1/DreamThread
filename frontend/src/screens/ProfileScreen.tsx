import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, TrendingUp, Info, Brain, Sparkles, Activity, CloudOff, X, Save, User, MessageCircle } from 'lucide-react';
import { SleepScientistChat } from './SleepScientistChat';

const API_URL = 'http://localhost:8000';

export function ProfileScreen() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showChat, setShowChat] = useState(false);

  const loadData = () => {
    setLoading(true);
    fetch(`${API_URL}/profile`)
      .then(res => {
        if (!res.ok) throw new Error('Failed');
        return res.json();
      })
      .then(data => {
        setStats(data);
        setLoading(false);
      })
      .catch(() => {
        setError(true);
        setLoading(false);
      });
  };

  useEffect(() => { loadData(); }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
        <p className="text-white/20 text-xs tracking-widest uppercase">Loading Psyche</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-8">
        <CloudOff size={40} className="text-white/10 mb-4" />
        <p className="text-white/30 text-sm mb-1">Could not reach the server</p>
        <p className="text-white/15 text-xs">Make sure the backend is running on port 8000</p>
      </div>
    );
  }

  const total = Object.values(stats.archetype_mix).reduce((a: any, b: any) => a + b, 0) as number;
  const hasData = total > 0;
  const profile = stats.user_profile;

  return (
    <div className="p-7 space-y-7 pb-8">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-3xl font-light text-white/90">Your Psyche</h2>
          <p className="text-white/30 text-sm mt-1">Longitudinal Analysis</p>
        </div>
        <button 
          onClick={() => setShowSettings(true)}
          className="p-2.5 glass-button rounded-full"
        >
          <Settings size={18} className="text-white/50" />
        </button>
      </div>

      {/* Profile Summary (if populated) */}
      {profile && (profile.age || profile.occupation || profile.hobbies) && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4">
          <div className="flex items-center gap-2 mb-2">
            <User size={14} className="text-primary/70" />
            <span className="text-[10px] uppercase tracking-widest text-white/40 font-medium">Dreamer Profile</span>
          </div>
          <p className="text-xs text-white/50 leading-relaxed">
            {[
              profile.age && `${profile.age}y/o`,
              profile.sex,
              profile.occupation,
            ].filter(Boolean).join(' · ')}
            {profile.hobbies && (
              <span className="block mt-1 text-white/30">{profile.hobbies}</span>
            )}
          </p>
        </motion.div>
      )}

      {!hasData ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-20 h-20 rounded-full bg-white/[0.03] border border-white/10 flex items-center justify-center mb-6">
            <TrendingUp size={28} className="text-white/15" />
          </div>
          <p className="text-white/40 text-sm mb-1">No analysis data yet</p>
          <p className="text-white/20 text-xs max-w-[240px]">
            Record dreams and select agents to build your psyche profile
          </p>
        </motion.div>
      ) : (
        <>
          {/* Archetype Mix */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="glass-card p-6 space-y-5">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-primary" />
              <h3 className="text-xs font-medium uppercase tracking-widest text-white/60">Archetype Mix</h3>
            </div>
            <div className="space-y-4">
              <MixBar label="Jungian" count={stats.archetype_mix.Jungian} total={total} color="bg-violet-400" icon={<Sparkles size={12} className="text-violet-400" />} />
              <MixBar label="Freudian" count={stats.archetype_mix.Freudian} total={total} color="bg-pink-400" icon={<Brain size={12} className="text-pink-400" />} />
              <MixBar label="BioSocial" count={stats.archetype_mix.BioSocial} total={total} color="bg-blue-400" icon={<Activity size={12} className="text-blue-400" />} />
            </div>
          </motion.div>

          {/* Sleep Analytics */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="grid grid-cols-3 gap-3">
            <StatCard label="Sleep" value={stats.average_stats.sleep_quality.toFixed(1)} descriptor={getDescriptor(stats.average_stats.sleep_quality, 'sleep')} />
            <StatCard label="Stress" value={stats.average_stats.stress_level.toFixed(1)} descriptor={getDescriptor(stats.average_stats.stress_level, 'stress')} />
            <StatCard label="Social" value={stats.average_stats.social_energy.toFixed(1)} descriptor={getDescriptor(stats.average_stats.social_energy, 'social')} />
          </motion.div>

          {/* Subconscious Summary */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="glass-card p-5 border-l-[3px] border-l-primary flex flex-col items-start">
            <div className="flex items-center gap-2 mb-3">
              <Info size={14} className="text-primary" />
              <h3 className="text-xs font-medium text-white/60 uppercase tracking-widest">Subconscious Summary</h3>
            </div>
            <p className="text-[13px] text-white/50 leading-relaxed italic mb-4">
              "{stats.subconscious_summary}"
            </p>
            <button 
              onClick={() => setShowChat(true)}
              className="mt-auto py-2.5 px-4 bg-primary/20 text-primary-light border border-primary/30 rounded-full font-medium text-xs flex items-center gap-2 shadow-lg shadow-primary/10 active:scale-[0.98] transition-transform w-full justify-center"
            >
              <MessageCircle size={14} /> Get Personal Suggestions
            </button>
          </motion.div>
        </>
      )}

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <SettingsModal
            currentProfile={profile}
            onClose={() => setShowSettings(false)}
            onSaved={() => { setShowSettings(false); loadData(); }}
          />
        )}
      </AnimatePresence>

      {/* Sleep Scientist Chat Overlay */}
      <AnimatePresence>
        {showChat && (
          <SleepScientistChat
            onClose={() => setShowChat(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Settings Modal ─────────────────────────────────────────

function SettingsModal({ currentProfile, onClose, onSaved }: { currentProfile: any, onClose: () => void, onSaved: () => void }) {
  const [form, setForm] = useState({
    age: currentProfile?.age || '',
    sex: currentProfile?.sex || '',
    occupation: currentProfile?.occupation || '',
    hobbies: currentProfile?.hobbies || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await fetch(`${API_URL}/profile/user`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          age: form.age ? parseInt(form.age) : null,
          sex: form.sex || null,
          occupation: form.occupation || null,
          hobbies: form.hobbies || null,
        }),
      });
      onSaved();
    } catch (e) {
      console.error(e);
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-end justify-center"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="w-full max-w-md glass-card rounded-t-3xl p-6 pb-10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-medium text-white/90">Dreamer Profile</h3>
          <button onClick={onClose} className="p-1.5 glass-button rounded-full">
            <X size={16} className="text-white/50" />
          </button>
        </div>

        <div className="space-y-5">
          <FormField label="Age" value={form.age} onChange={(v) => setForm({...form, age: v})} placeholder="e.g. 21" type="number" />
          <FormSelect label="Sex" value={form.sex} onChange={(v) => setForm({...form, sex: v})} options={['', 'Male', 'Female', 'Non-binary', 'Prefer not to say']} />
          <FormField label="Occupation" value={form.occupation} onChange={(v) => setForm({...form, occupation: v})} placeholder="e.g. Undergraduate Student" />
          <FormField label="Hobbies & Interests" value={form.hobbies} onChange={(v) => setForm({...form, hobbies: v})} placeholder="e.g. Poker, SaaS development, UNC life" />
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="mt-8 w-full py-4 bg-primary text-white rounded-2xl font-semibold flex items-center justify-center gap-2 shadow-lg shadow-primary/20 active:scale-[0.98] transition-transform disabled:opacity-50"
        >
          <Save size={18} />
          {saving ? 'Saving...' : 'Save Profile'}
        </button>

        <p className="text-[10px] text-white/20 text-center mt-3">
          This data personalizes the Inner Parliament's interpretations
        </p>
      </motion.div>
    </motion.div>
  );
}

function FormField({ label, value, onChange, placeholder, type = 'text' }: { label: string, value: string, onChange: (v: string) => void, placeholder: string, type?: string }) {
  return (
    <div>
      <label className="block text-[10px] uppercase tracking-widest text-white/40 mb-2">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white/80 placeholder:text-white/20 focus:outline-none focus:border-primary/40 transition-colors"
      />
    </div>
  );
}

function FormSelect({ label, value, onChange, options }: { label: string, value: string, onChange: (v: string) => void, options: string[] }) {
  return (
    <div>
      <label className="block text-[10px] uppercase tracking-widest text-white/40 mb-2">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white/80 focus:outline-none focus:border-primary/40 transition-colors appearance-none"
      >
        {options.map(o => <option key={o} value={o} className="bg-gray-900">{o || 'Select...'}</option>)}
      </select>
    </div>
  );
}

// ─── Shared Components ──────────────────────────────────────

function getDescriptor(value: number, type: string): string {
  if (type === 'sleep') { return value >= 7 ? 'Good' : value >= 4 ? 'Fair' : 'Poor'; }
  if (type === 'stress') { return value >= 7 ? 'High' : value >= 4 ? 'Medium' : 'Low'; }
  return value >= 7 ? 'High' : value >= 4 ? 'Medium' : 'Low';
}

function MixBar({ label, count, total, color, icon }: { label: string, count: number, total: number, color: string, icon: React.ReactNode }) {
  const percentage = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[10px] uppercase font-medium tracking-wider text-white/40">
          {icon}
          <span>{label}</span>
        </div>
        <span className="text-[10px] font-bold text-white/30 tabular-nums">{count} — {percentage.toFixed(0)}%</span>
      </div>
      <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
        <motion.div initial={{ width: 0 }} animate={{ width: `${percentage}%` }} transition={{ duration: 1, ease: "easeOut" }}
          className={`h-full ${color} rounded-full`} />
      </div>
    </div>
  );
}

function StatCard({ label, value, descriptor }: { label: string, value: string, descriptor: string }) {
  return (
    <div className="glass-card p-4 text-center">
      <p className="text-[9px] uppercase tracking-widest text-white/25 mb-2">{label}</p>
      <span className="text-xl font-light text-white/85 tabular-nums">{value}</span>
      <p className="text-[9px] text-primary/60 mt-1 uppercase tracking-wider">{descriptor}</p>
    </div>
  );
}
