import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Send, Bot, User, Loader2 } from 'lucide-react';

const API_URL = 'http://localhost:8000';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export function SleepScientistChat({ onClose }: { onClose: () => void }) {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: 'Hello. I am the Sleep Scientist. I have analyzed your aggregated dream and sleep metrics. What would you like to know about your subconscious patterns?' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    
    const userMsg = input.trim();
    setInput('');
    const newMessages = [...messages, { role: 'user', content: userMsg } as Message];
    setMessages(newMessages);
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/chat/sleep-scientist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg,
          history: messages.map(m => ({ role: 'user', content: m.content })) // Simplified history format matching backend
        })
      });
      
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
    } catch (e) {
      console.error(e);
      setMessages(prev => [...prev, { role: 'assistant', content: 'I lost connection to the primary database. Please try again later.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-md flex flex-col items-center justify-end"
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="w-full max-w-md h-[85vh] bg-black/40 border-t border-white/10 rounded-t-3xl flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center border border-primary/30">
              <Bot size={16} className="text-primary-light" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-white/90">Sleep Scientist</h3>
              <p className="text-[10px] text-white/40 uppercase tracking-widest flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Monitoring State
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 glass-button rounded-full">
            <X size={18} className="text-white/60" />
          </button>
        </div>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed ${
                msg.role === 'user' 
                  ? 'bg-primary text-white shadow-lg shadow-primary/20 rounded-tr-sm' 
                  : 'bg-white/10 text-white/80 rounded-tl-sm backdrop-blur-md'
              }`}>
                {msg.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-white/5 rounded-2xl rounded-tl-sm p-4 w-16 flex items-center justify-center">
                <Loader2 size={16} className="text-white/40 animate-spin" />
              </div>
            </div>
          )}
          <div ref={endOfMessagesRef} />
        </div>

        {/* Input Area */}
        <div className="p-5 pb-8 border-t border-white/5 bg-black/20">
          <div className="relative flex items-center shadow-lg bg-white/5 backdrop-blur-md border border-white/10 rounded-full">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask about your subconscious patterns..."
              className="w-full bg-transparent text-sm text-white/90 placeholder:text-white/20 py-4 pl-5 pr-14 focus:outline-none"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || loading}
              className="absolute right-2 p-2.5 bg-primary rounded-full text-white hover:bg-primary-light transition-colors disabled:opacity-50"
            >
              <Send size={16} className="-ml-0.5 mt-0.5" />
            </button>
          </div>
          <p className="text-[10px] text-white/20 text-center mt-4 px-4">
            Responses are procedurally generated by Llama 3.2 based on your telemetry. This chat is temporary.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
