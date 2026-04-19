import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, Square, Sparkles, RefreshCw } from 'lucide-react';

// Browser Speech Recognition types
interface SpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

type PulseStage = 'idle' | 'recording' | 'review';

export function PulseScreen({ onNext }: { onNext: (data: { transcript: string }) => void }) {
  const [stage, setStage] = useState<PulseStage>('idle');
  const [elapsedTime, setElapsedTime] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');    // finalized words
  const [interimText, setInterimText] = useState('');          // words still being recognized
  const [editableTranscript, setEditableTranscript] = useState('');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recognitionRef = useRef<any>(null);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch {}
      }
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Timer
  useEffect(() => {
    if (stage === 'recording') {
      timerRef.current = setInterval(() => setElapsedTime(t => t + 1), 1000);
      return () => { if (timerRef.current) clearInterval(timerRef.current); };
    } else {
      setElapsedTime(0);
    }
  }, [stage]);

  const startRecording = useCallback(() => {
    setLiveTranscript('');
    setInterimText('');
    setEditableTranscript('');
    setStage('recording');

    // Check for browser Speech Recognition support
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn('Speech Recognition not supported in this browser');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalText = '';
      let interim = '';

      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalText += result[0].transcript + ' ';
        } else {
          interim += result[0].transcript;
        }
      }

      if (finalText) {
        setLiveTranscript(finalText.trim());
      }
      setInterimText(interim);
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
    };

    recognition.onend = () => {
      // If still in recording mode, restart (browser sometimes auto-stops)
      if (recognitionRef.current && stage === 'recording') {
        try { recognition.start(); } catch {}
      }
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
    } catch (e) {
      console.error('Could not start speech recognition:', e);
    }
  }, [stage]);

  const stopRecording = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      recognitionRef.current = null;
    }

    const fullTranscript = (liveTranscript + ' ' + interimText).trim();

    if (timerRef.current) clearInterval(timerRef.current);
    setElapsedTime(0);

    if (fullTranscript.length > 0) {
      setEditableTranscript(fullTranscript);
      setStage('review');
    } else {
      setStage('idle');
    }
  }, [liveTranscript, interimText]);

  const handleManifest = () => {
    if (editableTranscript.trim()) {
      onNext({ transcript: editableTranscript });
    }
  };

  const handleToggle = () => {
    if (stage === 'recording') {
      stopRecording();
    } else if (stage === 'review') {
      handleManifest();
    } else {
      startRecording();
    }
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const displayText = liveTranscript + (interimText ? ' ' + interimText : '');

  return (
    <div className="flex flex-col items-center justify-center min-h-[85vh] px-8 text-center mt-[-40px]">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-4xl font-light tracking-tight mb-2 text-white/90">
          {stage === 'recording' ? 'Listening...' : stage === 'review' ? 'Refine the Fragment' : 'Capture the Vibe'}
        </h1>
        <p className="text-white/40 font-light max-w-[280px] mx-auto text-sm">
          {stage === 'recording' 
            ? 'Speak your dream fragment aloud.' 
            : stage === 'review'
            ? 'Polishing the words before manifestation.'
            : 'Tap the mic and describe your dream before it fades.'}
        </p>
      </motion.div>

      {/* Mic Button */}
      <div className="relative mb-6">
        <AnimatePresence>
          {stage === 'recording' && (
            <>
              <motion.div
                key="ring1"
                initial={{ scale: 1, opacity: 0.5 }}
                animate={{ scale: 1.8, opacity: 0 }}
                transition={{ duration: 2, repeat: Infinity }}
                className="absolute inset-0 rounded-full bg-primary/20 blur-xl"
              />
              <motion.div
                key="ring2"
                initial={{ scale: 1, opacity: 0.3 }}
                animate={{ scale: 2.5, opacity: 0 }}
                transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
                className="absolute inset-0 rounded-full bg-secondary/10 blur-2xl"
              />
            </>
          )}
        </AnimatePresence>

        <button
          onClick={handleToggle}
          className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center transition-all duration-700 ${
            stage === 'recording' 
              ? 'bg-primary shadow-[0_0_60px_rgba(139,92,246,0.4)] border-2 border-white/20' 
              : stage === 'review'
              ? 'bg-primary shadow-[0_0_40px_rgba(139,92,246,0.3)] border-2 border-white/30 scale-110'
              : 'bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20'
          }`}
        >
          {stage === 'recording' ? (
            <Square className="text-white fill-white" size={24} />
          ) : stage === 'review' ? (
            <Sparkles className="text-white fill-white" size={28} />
          ) : (
            <Mic className="text-white" size={32} />
          )}
        </button>
      </div>

      {/* Timer / Action Label */}
      <div className="h-6 text-white/30 text-xs font-mono tracking-widest mb-6 uppercase">
        {stage === 'recording' ? formatTime(elapsedTime) : stage === 'review' ? 'Manifest Fragment' : 'TAP TO BEGIN'}
      </div>

      {/* Transcript Display / Editor */}
      <div className="w-full max-w-sm">
        <AnimatePresence mode="wait">
          {stage === 'recording' && (
            <motion.div
              key="live"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="w-full min-h-[8rem] bg-white/5 border border-white/10 rounded-2xl p-5 text-left backdrop-blur-sm"
            >
              {displayText ? (
                <p className="text-sm text-white/80 leading-relaxed">
                  {liveTranscript}
                  {interimText && (
                    <span className="text-white/40">{' '}{interimText}</span>
                  )}
                  <span className="inline-block w-0.5 h-4 bg-primary ml-1 animate-pulse align-middle" />
                </p>
              ) : (
                <p className="text-sm text-white/20 italic">
                  Waiting for speech...
                </p>
              )}
            </motion.div>
          )}

          {stage === 'review' && (
            <motion.div
              key="edit"
              initial={{ opacity: 0, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative group"
            >
              <textarea
                value={editableTranscript}
                onChange={(e) => setEditableTranscript(e.target.value)}
                autoFocus
                className="w-full min-h-[8rem] bg-white/10 border border-white/20 rounded-2xl p-5 text-left text-sm text-white/90 leading-relaxed outline-none focus:border-primary/50 transition-colors resize-none scrollbar-hide"
                placeholder="Describe your dream fragment..."
              />
              <div className="absolute top-3 right-3 opacity-30">
                <Sparkles size={14} className="text-primary" />
              </div>
              
              <button 
                onClick={() => setStage('idle')}
                className="flex items-center gap-1.5 mx-auto mt-4 text-[10px] text-white/30 uppercase font-bold tracking-[0.2em] hover:text-white/60 transition-colors"
              >
                <RefreshCw size={10} /> Discard & Restart
              </button>
            </motion.div>
          )}

          {stage === 'idle' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-white/15 text-[11px] mt-2 tracking-wide font-light max-w-[200px] mx-auto italic"
            >
              Your spoken words will appear here in real-time
            </motion.div>
          )}
        </AnimatePresence>
        
        {stage === 'recording' && (
          <p className="text-[9px] text-white/20 mt-3 tracking-[0.2em] uppercase font-bold">
            LIVE TRANSCRIPTION
          </p>
        )}
      </div>
    </div>
  );
}
