"use client";
import { AnimatePresence, motion } from 'framer-motion';
import { 
  BarChart2, 
  Bot, 
  CheckCircle, 
  Download, 
  Mic, 
  PlayCircle, 
  Settings, 
  User, 
  Briefcase, 
  Code, 
  Signal, 
  FileText, 
  Sparkles, 
  CheckCircle2, 
  Target, 
  Clock, 
  Heart, 
  Headphones, 
  HelpCircle,
  Play,
  ChevronDown
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import api from '../../lib/api';

// ─── Silence-detection config ────────────────────────────────────────────────
const SILENCE_DELAY_MS = 6000; // 6s of silence after speaking before auto-submitting

export default function Interview() {
  const { user } = useAuth();
  const { addNotification } = useNotification();
  const router = useRouter();

  // ── Config phase ──
  const [config, setConfig] = useState({
    role: 'Frontend Developer',
    type: 'Technical',
    difficulty: 'Medium',
    experience: 'Junior (1-3 yrs)',
    domain: 'General / Tech'
  });
  const [resumeFile, setResumeFile] = useState(null);

  // ── Session phase ──
  const [session, setSession] = useState(null);
  const [isStarting, setIsStarting] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [results, setResults] = useState([]);

  // ── Voice state ──
  const [liveTranscript, setLiveTranscript] = useState(''); // interim words
  const [finalTranscript, setFinalTranscript] = useState(''); // confirmed words
  const [isListening, setIsListening] = useState(false);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [micStatus, setMicStatus] = useState('idle'); // 'idle' | 'listening' | 'processing'

  // ── Waveform bars ──
  const [barHeights, setBarHeights] = useState(Array(24).fill(4));

  // ── Refs ──
  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const silenceCountdownRef = useRef(null);
  const audioContextRef = useRef(null);
  const vadIntervalRef = useRef(null);
  const lastSpeechTimeRef = useRef(0);
  const hasSpokenRef = useRef(false);
  const isTranscribingChunkRef = useRef(false);
  const speechApiFailedRef = useRef(false);
  const autoStartedRef = useRef(false);
  const [silenceCountdown, setSilenceCountdown] = useState(null);
  const finalTranscriptRef = useRef('');
  const liveTranscriptRef = useRef('');
  const isEvaluatingRef = useRef(false);
  const isAiSpeakingRef = useRef(false);
  const scrollRef = useRef(null);
  const animFrameRef = useRef(null);
  
  // Refs for async onstop handler
  const sessionRef = useRef(session);
  const currentIndexRef = useRef(currentIndex);
  const configRef = useRef(config);
  const isListeningRef = useRef(false);
  const resultsRef = useRef(results);

  // keep refs in sync
  useEffect(() => { sessionRef.current = session; }, [session]);
  useEffect(() => { currentIndexRef.current = currentIndex; }, [currentIndex]);
  useEffect(() => { configRef.current = config; }, [config]);
  useEffect(() => { isListeningRef.current = isListening; }, [isListening]);
  useEffect(() => { resultsRef.current = results; }, [results]);
  useEffect(() => { finalTranscriptRef.current = finalTranscript; }, [finalTranscript]);
  useEffect(() => { liveTranscriptRef.current = liveTranscript; }, [liveTranscript]);
  useEffect(() => { isEvaluatingRef.current = isEvaluating; }, [isEvaluating]);
  useEffect(() => { isAiSpeakingRef.current = isAiSpeaking; }, [isAiSpeaking]);

  // ── Scroll to bottom ──
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [results, currentIndex, isEvaluating, liveTranscript]);

  // ─────────────────────────────────────────────────────────────────────────
  // Waveform animation while listening
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (isListening) {
      const animate = () => {
        setBarHeights(prev =>
          prev.map(() => Math.random() * 32 + 4)
        );
        animFrameRef.current = requestAnimationFrame(animate);
      };
      animFrameRef.current = requestAnimationFrame(animate);
    } else {
      cancelAnimationFrame(animFrameRef.current);
      setBarHeights(Array(24).fill(4));
    }
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [isListening]);

  // ─────────────────────────────────────────────────────────────────────────
  // Setup MediaRecorder for Whisper AI Transcription
  // ─────────────────────────────────────────────────────────────────────────
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      clearTimeout(silenceTimerRef.current);
      clearInterval(silenceCountdownRef.current);
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch {}
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const clearSilenceTimers = useCallback(() => {
    clearTimeout(silenceTimerRef.current);
    clearInterval(silenceCountdownRef.current);
    clearInterval(vadIntervalRef.current);
    if (audioContextRef.current) {
      try { audioContextRef.current.close(); } catch {}
      audioContextRef.current = null;
    }
    setSilenceCountdown(null);
  }, []);

  const stopListening = useCallback(() => {
    clearSilenceTimers();
    isListeningRef.current = false;
    setIsListening(false);
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  }, [clearSilenceTimers]);

  const resetSilenceTimer = useCallback(() => {
    clearSilenceTimers();
    let remaining = Math.ceil(SILENCE_DELAY_MS / 1000);
    setSilenceCountdown(remaining);
    silenceCountdownRef.current = setInterval(() => {
      remaining -= 1;
      if (remaining > 0) setSilenceCountdown(remaining);
      else clearInterval(silenceCountdownRef.current);
    }, 1000);
    silenceTimerRef.current = setTimeout(() => {
      const hasText = (finalTranscriptRef.current + liveTranscriptRef.current).trim().length > 0;
      if (isListeningRef.current && hasText) {
        stopListening();
      } else {
        clearSilenceTimers();
      }
    }, SILENCE_DELAY_MS);
  }, [clearSilenceTimers, stopListening]);

  // ─────────────────────────────────────────────────────────────────────────
  // Start / stop mic (Real-time Web Speech API + Live Chunked Whisper + VAD)
  // ─────────────────────────────────────────────────────────────────────────
  const startListening = useCallback(async () => {
    if (isListeningRef.current) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      isListeningRef.current = true;
      setIsListening(true);
      setMicStatus('listening');
      hasSpokenRef.current = false;
      lastSpeechTimeRef.current = Date.now();
      speechApiFailedRef.current = false;
      isTranscribingChunkRef.current = false;

      // 1. Web Audio API Volume/Silence Detector (works in ALL browsers)
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const audioCtx = new AudioCtx();
        audioContextRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        vadIntervalRef.current = setInterval(() => {
          if (!isListeningRef.current) return;
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
          const avgVol = sum / dataArray.length;

          if (avgVol > 12) {
            hasSpokenRef.current = true;
            lastSpeechTimeRef.current = Date.now();
            setSilenceCountdown(null);
          } else if (hasSpokenRef.current) {
            const silentMs = Date.now() - lastSpeechTimeRef.current;
            const remaining = Math.ceil((SILENCE_DELAY_MS - silentMs) / 1000);
            if (silentMs >= SILENCE_DELAY_MS) {
              const hasText = (finalTranscriptRef.current + liveTranscriptRef.current).trim().length > 0;
              if (hasText || audioChunksRef.current.length > 0) {
                stopListening();
              }
            } else if (silentMs >= 1500 && remaining > 0) {
              setSilenceCountdown(remaining);
            }
          }
        }, 250);
      } catch (vadErr) {
        console.warn('VAD unavailable:', vadErr);
      }

      // 2. Start real-time SpeechRecognition (instant word-by-word when supported)
      const SpeechRecognition = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
      let baseText = finalTranscriptRef.current ? finalTranscriptRef.current.trim() + ' ' : '';

      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';
        recognitionRef.current = recognition;

        recognition.onresult = (event) => {
          let confirmed = '';
          let interim = '';
          for (let i = 0; i < event.results.length; i++) {
            const transcriptPiece = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              confirmed += transcriptPiece + ' ';
            } else {
              interim += transcriptPiece;
            }
          }
          const fullConfirmed = (baseText + confirmed).trim();
          finalTranscriptRef.current = fullConfirmed;
          liveTranscriptRef.current = interim;
          setFinalTranscript(fullConfirmed);
          setLiveTranscript(interim);

          if ((fullConfirmed + interim).trim().length > 0) {
            hasSpokenRef.current = true;
            lastSpeechTimeRef.current = Date.now();
            resetSilenceTimer();
          }
        };

        recognition.onerror = (e) => {
          if (e.error === 'network' || e.error === 'not-allowed' || e.error === 'service-not-allowed') {
            speechApiFailedRef.current = true;
          }
          if (e.error !== 'no-speech' && e.error !== 'aborted') {
            console.warn('SpeechRecognition fallback to live Whisper:', e.error);
          }
        };

        recognition.onend = () => {
          if (isListeningRef.current && !speechApiFailedRef.current && recognitionRef.current === recognition) {
            baseText = finalTranscriptRef.current ? finalTranscriptRef.current.trim() + ' ' : '';
            try { recognition.start(); } catch {}
          }
        };

        try { recognition.start(); } catch { speechApiFailedRef.current = true; }
      } else {
        speechApiFailedRef.current = true;
      }

      // 3. Setup MediaRecorder with 2.5s timeslice for live Whisper streaming when SpeechRecognition fails
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = async (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
          // If Web Speech API failed/unavailable and user has spoken, stream live Whisper updates
          if (
            isListeningRef.current &&
            (speechApiFailedRef.current || !finalTranscriptRef.current) &&
            hasSpokenRef.current &&
            !isTranscribingChunkRef.current
          ) {
            isTranscribingChunkRef.current = true;
            try {
              const liveBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
              const fd = new FormData();
              fd.append('file', liveBlob, 'live.webm');
              const res = await api.post('/interview/transcribe', fd, {
                headers: { 'Content-Type': 'multipart/form-data' }
              });
              if (isListeningRef.current && res.data?.text?.trim()) {
                const txt = res.data.text.trim();
                finalTranscriptRef.current = txt;
                setFinalTranscript(txt);
                setLiveTranscript('');
              }
            } catch {
              // ignore chunk errors while recording
            } finally {
              isTranscribingChunkRef.current = false;
            }
          }
        }
      };

      mediaRecorder.onstop = async () => {
        clearSilenceTimers();
        setIsEvaluating(true);
        setMicStatus('processing');

        let answerToSubmit = (finalTranscriptRef.current + ' ' + liveTranscriptRef.current).trim();

        // Final high-accuracy Whisper pass if SpeechRecognition failed or empty
        if ((speechApiFailedRef.current || !answerToSubmit) && audioChunksRef.current.length > 0) {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const formData = new FormData();
          formData.append('file', audioBlob, 'recording.webm');
          setLiveTranscript('Finalizing speech transcription...');
          try {
            const res = await api.post('/interview/transcribe', formData, {
              headers: { 'Content-Type': 'multipart/form-data' }
            });
            if (res.data?.text?.trim()) {
              answerToSubmit = res.data.text.trim();
            }
          } catch (err) {
            console.error(err);
          }
        }

        setFinalTranscript('');
        finalTranscriptRef.current = '';
        liveTranscriptRef.current = '';
        setLiveTranscript('Moving to next question...');

        if (answerToSubmit) {
          const currentSession = sessionRef.current;
          const currentQIndex = currentIndexRef.current;
          const question = currentSession?.questions[currentQIndex];
          try {
            const evalRes = await api.post('/interview/evaluate', {
              session_id: currentSession.session_id,
              question: question.question,
              answer: answerToSubmit,
              role: configRef.current.role,
            });
            setResults(prev => [...prev, { question, answer: answerToSubmit, evaluation: evalRes.data.evaluation }]);
            if (evalRes.data.next_question) {
              setSession(prev => ({ ...prev, questions: [...prev.questions, evalRes.data.next_question] }));
              setCurrentIndex(prev => prev + 1);
            } else {
              setSession(prev => ({ ...prev, finished: true }));
              const finalResults = [...resultsRef.current, { question, answer: answerToSubmit, evaluation: evalRes.data.evaluation }];
              const avgScore = Math.round(finalResults.reduce((a, c) => a + c.evaluation.score, 0) / finalResults.length);

              api.get('/user/stats').then(statsRes => {
                const historicalAvg = statsRes.data?.avg_interview_score || 0;
                if (historicalAvg > 0 && avgScore > historicalAvg) {
                  addNotification({
                    title: 'Interview Improvement! 📈',
                    message: `Amazing! You scored ${avgScore}/100, which is higher than your average of ${historicalAvg}. Keep it up!`,
                    type: 'success'
                  });
                } else {
                  addNotification({
                    title: 'Interview Completed! 🎉',
                    message: `You successfully completed the interview with a score of ${avgScore}/100. Great job!`,
                    type: 'success'
                  });
                }
              }).catch(() => {
                addNotification({
                  title: 'Interview Completed! 🎉',
                  message: 'You successfully completed the interview. Great job! Check out your detailed feedback.',
                  type: 'success'
                });
              });
            }
          } catch (err) {
            console.error('Evaluation failed', err);
          }
        }

        setIsEvaluating(false);
        setLiveTranscript('');
        setMicStatus('idle');
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start(2500);
    } catch (err) {
      isListeningRef.current = false;
      setIsListening(false);
      alert('Microphone access denied or not available.');
      console.error(err);
    }
  }, [addNotification, clearSilenceTimers, resetSilenceTimer, stopListening]);

  // ─────────────────────────────────────────────────────────────────────────
  // TTS — speak question, then auto-start listening
  // ─────────────────────────────────────────────────────────────────────────
  const speakQuestion = useCallback((text) => {
    if (!('speechSynthesis' in window)) {
      startListening();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onstart = () => {
      isAiSpeakingRef.current = true;
      setIsAiSpeaking(true);
      stopListening();
    };
    utterance.onend = () => {
      isAiSpeakingRef.current = false;
      setIsAiSpeaking(false);
      // small delay then start listening
      setTimeout(() => startListening(), 600);
    };
    utterance.onerror = () => {
      isAiSpeakingRef.current = false;
      setIsAiSpeaking(false);
      startListening();
    };

    window.speechSynthesis.speak(utterance);
  }, [startListening, stopListening]);

  // Speak whenever question changes
  useEffect(() => {
    if (!session || session.finished) return;
    const q = session.questions[currentIndex];
    if (q) {
      setFinalTranscript('');
      setLiveTranscript('');
      speakQuestion(q.question);
    }
  }, [session, currentIndex]); // eslint-disable-line

  const submitAnswer = useCallback(async () => {
    // If we are recording, stopListening will trigger onstop which handles Whisper + evaluation
    if (isListeningRef.current) {
      stopListening();
    } else {
      // Manual typing submission
      const answer = finalTranscriptRef.current.trim();
      if (!answer || isEvaluatingRef.current) return;
      
      setIsEvaluating(true);
      setLiveTranscript('Moving to next question...');
      const currentSession = sessionRef.current;
      const currentQIndex = currentIndexRef.current;
      const question = currentSession?.questions[currentQIndex];
      
      try {
        const evalRes = await api.post('/interview/evaluate', {
          session_id: currentSession.session_id,
          question: question.question,
          answer: answer,
          role: configRef.current.role,
        });
        setResults(prev => [...prev, { question, answer: answer, evaluation: evalRes.data.evaluation }]);
        if (evalRes.data.next_question) {
          setSession(prev => ({ ...prev, questions: [...prev.questions, evalRes.data.next_question] }));
          setCurrentIndex(prev => prev + 1);
        } else {
          setSession(prev => ({ ...prev, finished: true }));
          const finalResults = [...resultsRef.current, { question, answer: answer, evaluation: evalRes.data.evaluation }];
          const avgScore = Math.round(finalResults.reduce((a, c) => a + c.evaluation.score, 0) / finalResults.length);
          
          api.get('/user/stats').then(statsRes => {
            const historicalAvg = statsRes.data?.avg_interview_score || 0;
            if (historicalAvg > 0 && avgScore > historicalAvg) {
              addNotification({
                title: 'Interview Improvement! 📈',
                message: `Amazing! You scored ${avgScore}/100, which is higher than your average of ${historicalAvg}. Keep it up!`,
                type: 'success'
              });
            } else {
              addNotification({
                title: 'Interview Completed! 🎉',
                message: `You successfully completed the interview with a score of ${avgScore}/100. Great job!`,
                type: 'success'
              });
            }
          }).catch(() => {
            addNotification({
              title: 'Interview Completed! 🎉',
              message: 'You successfully completed the interview. Great job! Check out your detailed feedback.',
              type: 'success'
            });
          });
        }
      } catch (err) {
        console.error('Evaluation failed', err);
      }
      setIsEvaluating(false);
      setLiveTranscript('');
      setFinalTranscript('');
    }
  }, [stopListening]);

  // ─── Start session ───
  const startSession = useCallback(async (overrideConfig = null, targetedCtx = null) => {
    const activeCfg = overrideConfig || configRef.current;
    // We allow starting without resume since the backend can fetch the latest one automatically
    setIsStarting(true);
    try {
      const formData = new FormData();
      formData.append('role', activeCfg.role);
      formData.append('type', activeCfg.type);
      formData.append('difficulty', activeCfg.difficulty);
      formData.append('experience', activeCfg.experience);
      formData.append('domain', activeCfg.domain);
      if (targetedCtx?.resume_id) {
        formData.append('resume_id', String(targetedCtx.resume_id));
      }
      if (targetedCtx?.focus_areas) {
        formData.append('focus_areas', targetedCtx.focus_areas);
      }
      if (resumeFile && !overrideConfig) {
        formData.append('file', resumeFile);
      }

      const res = await api.post('/interview/start', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setSession(res.data);
    } catch {
      alert('Failed to start session. Ensure backend is running.');
    } finally {
      setIsStarting(false);
    }
  }, [resumeFile]);

  // Auto-start immediately when redirected from Resume Analyzer
  useEffect(() => {
    if (!user || autoStartedRef.current || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autoStart') === '1') {
      const raw = sessionStorage.getItem('targetedInterviewContext');
      if (raw) {
        autoStartedRef.current = true;
        sessionStorage.removeItem('targetedInterviewContext');
        try {
          const parsed = JSON.parse(raw);
          const nextConfig = {
            ...configRef.current,
            role: parsed.role || configRef.current.role,
            experience: parsed.experience || configRef.current.experience,
            type: 'Technical',
            difficulty: 'Medium'
          };
          setConfig(nextConfig);
          configRef.current = nextConfig;
          startSession(nextConfig, parsed);
        } catch (e) {
          console.warn('Failed to parse targeted interview context:', e);
        }
      }
    }
  }, [user, startSession]);

  const scoreColor = (s) => s >= 75 ? '#10b981' : s >= 50 ? '#f59e0b' : '#ef4444';

  if (!user) return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center gap-6 text-center max-w-md mx-auto fade-in">
      <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-md animate-float">
        <User size={32} />
      </div>
      <div className="space-y-2">
        <h2 className="text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 font-sans">Sign in to start mock interview</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed">Practice with our AI and get real-time feedback on your performance.</p>
      </div>
      <div className="flex gap-4.5 w-full mt-3">
        <button onClick={() => router.push('/login')} className="flex-1 py-2.5 bg-[#3b59df] text-white rounded-xl font-bold hover:bg-[#2c45b8] transition-colors">Sign In</button>
        <button onClick={() => router.push('/register')} className="flex-1 py-2.5 bg-white dark:bg-[#121629] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 rounded-xl font-bold hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">Create Account</button>
      </div>
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER — Config screen (Two-column redesign matching mockup)
  // ═══════════════════════════════════════════════════════════════════════════
  if (!session) {
    const popularRoles = [
      'Frontend Developer',
      'Backend Developer',
      'Full Stack Developer',
      'Software Engineer',
      'Data Scientist',
      'AI/ML Engineer',
      'DevOps Engineer',
      'Product Manager',
      'UI/UX Designer',
    ];

    return (
      <div className="py-2 max-w-5xl mx-auto w-full fade-in">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          
          {/* LEFT: Configure Interview Card (2 cols) */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-2 bg-white dark:bg-[#121629] rounded-3xl md:rounded-2xl p-5 md:p-6 border border-slate-200 dark:border-white/5 shadow-sm relative overflow-hidden"
          >
            {/* Design accents */}
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50 dark:bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-purple-50 dark:bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

            {/* Header */}
            <div className="flex flex-col items-center text-center mb-5 relative z-10">
              <div className="w-12 h-12 rounded-full border border-dashed border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 mb-2.5 animate-pulse">
                <Settings size={22} className="text-indigo-600 dark:text-indigo-400" />
              </div>
              <h1 className="text-2xl font-extrabold tracking-wide text-slate-900 dark:text-white font-sans">Configure Interview</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold tracking-wide mt-1 flex items-center gap-1.5">
                <span className="w-1 h-1 rounded-full bg-indigo-500"></span> Fully voice-driven
                <span className="w-1 h-1 rounded-full bg-purple-500"></span> Hands-free
                <span className="w-1 h-1 rounded-full bg-cyan-500"></span> AI-powered
              </p>
            </div>

            {/* Form Fields */}
            <div className="space-y-4 relative z-10">
              {/* Job Role Selection */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Job Role</label>
                <div className="relative flex items-center">
                  <Briefcase className="absolute left-4 text-slate-400 dark:text-slate-500" size={15} />
                  <select
                    value={config.role}
                    onChange={e => setConfig({ ...config, role: e.target.value })}
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-[#1a1f33] border border-slate-200 dark:border-white/10 rounded-xl text-slate-800 dark:text-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all appearance-none cursor-pointer"
                  >
                    {popularRoles.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-4 text-slate-500 pointer-events-none" size={16} />
                </div>
              </div>

              {/* Grid: Interview Type & Difficulty */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Interview Type */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Interview Type</label>
                  <div className="relative flex items-center">
                    <Code className="absolute left-4 text-slate-400 dark:text-slate-500" size={15} />
                    <select
                      value={config.type}
                      onChange={e => setConfig({ ...config, type: e.target.value })}
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-[#1a1f33] border border-slate-200 dark:border-white/10 rounded-xl text-slate-800 dark:text-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all appearance-none cursor-pointer"
                    >
                      <option>Technical</option>
                      <option>Behavioral</option>
                      <option>HR</option>
                    </select>
                    <ChevronDown className="absolute right-4 text-slate-500 pointer-events-none" size={14} />
                  </div>
                </div>

                {/* Difficulty */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Difficulty</label>
                  <div className="relative flex items-center">
                    <Signal className="absolute left-4 text-slate-400 dark:text-slate-500" size={15} />
                    <select
                      value={config.difficulty}
                      onChange={e => setConfig({ ...config, difficulty: e.target.value })}
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-[#1a1f33] border border-slate-200 dark:border-white/10 rounded-xl text-slate-800 dark:text-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all appearance-none cursor-pointer"
                    >
                      <option>Easy</option>
                      <option>Medium</option>
                      <option>Hard</option>
                    </select>
                    <ChevronDown className="absolute right-4 text-slate-500 pointer-events-none" size={14} />
                  </div>
                </div>
              </div>

              {/* Grid: Experience & Domain */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                {/* Experience Level */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Experience Level</label>
                  <div className="relative flex items-center">
                    <Signal className="absolute left-4 text-slate-400 dark:text-slate-500" size={15} />
                    <select
                      value={config.experience}
                      onChange={e => setConfig({ ...config, experience: e.target.value })}
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-[#1a1f33] border border-slate-200 dark:border-white/10 rounded-xl text-slate-800 dark:text-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all appearance-none cursor-pointer"
                    >
                      <option>Entry Level (0-1 yrs)</option>
                      <option>Junior (1-3 yrs)</option>
                      <option>Mid-Level (3-5 yrs)</option>
                      <option>Senior (5-8+ yrs)</option>
                      <option>Lead/Manager (8+ yrs)</option>
                    </select>
                    <ChevronDown className="absolute right-4 text-slate-500 pointer-events-none" size={14} />
                  </div>
                </div>

                {/* Domain / Industry */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Domain / Industry</label>
                  <div className="relative flex items-center">
                    <Briefcase className="absolute left-4 text-slate-400 dark:text-slate-500" size={15} />
                    <select
                      value={config.domain}
                      onChange={e => setConfig({ ...config, domain: e.target.value })}
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-[#1a1f33] border border-slate-200 dark:border-white/10 rounded-xl text-slate-800 dark:text-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all appearance-none cursor-pointer"
                    >
                      <option>General / Tech</option>
                      <option>FinTech / Banking</option>
                      <option>E-commerce / Retail</option>
                      <option>Healthcare / MedTech</option>
                      <option>EdTech</option>
                      <option>SaaS / B2B</option>
                    </select>
                    <ChevronDown className="absolute right-4 text-slate-500 pointer-events-none" size={14} />
                  </div>
                </div>
              </div>

              {/* Based on Resume (File Upload) */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Upload Resume</label>
                <div className="relative flex items-center">
                  <FileText className="absolute left-4 text-slate-400 dark:text-slate-500" size={15} />
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={e => setResumeFile(e.target.files[0])}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-[#1a1f33] border border-slate-200 dark:border-white/10 rounded-xl text-slate-800 dark:text-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all cursor-pointer file:mr-4 file:py-1 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-indigo-50 dark:file:bg-indigo-500/20 file:text-indigo-600 dark:file:text-indigo-400 hover:file:bg-indigo-100 dark:hover:file:bg-indigo-500/30"
                  />
                </div>
              </div>

              {/* Microphone alert card */}
              <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 shadow-sm mt-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
                  <Mic size={15} />
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-semibold mt-1">
                  The interview is <span className="text-indigo-600 dark:text-indigo-400 font-bold">interactive and voice-driven</span>. Click the mic to speak, review your transcribed answer in the text box, and click Send when you're ready.
                </div>
              </div>

              {/* Start button */}
              <motion.button 
                whileHover={!isStarting ? { scale: 1.02, y: -1 } : {}}
                whileTap={!isStarting ? { scale: 0.97 } : {}}
                transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                onClick={() => startSession()}
                disabled={isStarting}
                className="w-full mt-2 flex items-center justify-center gap-2.5 py-3 rounded-2xl bg-[#3b59df] hover:bg-[#2c45b8] text-white font-bold text-sm cursor-pointer shadow-md hover:shadow-lg transition-all duration-300 disabled:opacity-75 disabled:cursor-not-allowed"
              >
                {isStarting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Initializing Session...
                  </>
                ) : (
                  <>
                    <PlayCircle size={22} className="text-white" />
                    Start Interview
                  </>
                )}
              </motion.button>
            </div>
          </motion.div>

          {/* RIGHT: Tips & Guide Column (1 col) */}
          <div className="space-y-6 lg:col-span-1">
            
            {/* Tips Card */}
            <div className="bg-white dark:bg-[#121629] rounded-3xl md:rounded-2xl p-5 md:p-6 border border-slate-200 dark:border-white/5 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 w-16 h-16 bg-purple-50 dark:bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />
              <div className="flex items-center gap-3 mb-6 relative z-10">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center border border-indigo-100 dark:border-indigo-500/20 text-indigo-600 dark:text-indigo-400 shrink-0">
                  <Sparkles size={16} />
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white tracking-wide font-sans">Tips for Best Experience</h3>
              </div>

              {/* Tips Grid list */}
              <div className="space-y-5.5 relative z-10">
                {[
                  {
                    title: "Speak Clearly",
                    desc: "Answer in complete sentences for better evaluation.",
                    icon: Mic,
                    color: "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                  },
                  {
                    title: "Stay Focused",
                    desc: "Avoid background noise and interruptions.",
                    icon: Target,
                    color: "bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400"
                  },
                  {
                    title: "Take Your Time",
                    desc: "There's no rush. Think, speak, and respond.",
                    icon: Clock,
                    color: "bg-cyan-50 dark:bg-cyan-500/10 text-cyan-600 dark:text-cyan-400"
                  },
                  {
                    title: "Be Honest",
                    desc: "AI gives better feedback when you're real.",
                    icon: Heart,
                    color: "bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400"
                  }
                ].map((tip, idx) => {
                  const Icon = tip.icon;
                  return (
                    <div key={idx} className="flex gap-4">
                      <div className={`w-9.5 h-9.5 rounded-xl flex items-center justify-center shrink-0 ${tip.color}`}>
                        <Icon size={16} />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white tracking-wide">{tip.title}</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium mt-0.5">{tip.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Need Help Card */}
            <div className="bg-white dark:bg-[#121629] rounded-3xl md:rounded-2xl p-5 md:p-6 border border-slate-200 dark:border-white/5 shadow-sm relative overflow-hidden flex items-center justify-between">
              <div className="flex items-center gap-4 relative z-10">
                <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-[#1a1f33] border border-slate-100 dark:border-white/10 flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0">
                  <Headphones size={18} />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-white tracking-wide">Need help?</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal font-medium mt-0.5">Check our guide or contact support.</p>
                </div>
              </div>
            </div>
            
          </div>
          
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER — Results screen (Sleek redesigned view)
  // ═══════════════════════════════════════════════════════════════════════════
  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER — Results screen (Sleek redesigned view)
  // ═══════════════════════════════════════════════════════════════════════════
  if (session.finished) {
    const avgScore = results.length
      ? Math.round(results.reduce((a, c) => a + c.evaluation.score, 0) / results.length)
      : 0;

    const downloadInterviewReport = async () => {
      try {
        const response = await api.get(`/interview/${session.session_id}/report`);
        const reportData = response.data;
        
        const { jsPDF } = await import('jspdf');
        await import('jspdf-autotable');
        const doc = new jsPDF();
        
        doc.setFontSize(22);
        doc.setTextColor(40, 40, 40);
        doc.text('IntelliHire AI', 14, 20);
        doc.setFontSize(14);
        doc.setTextColor(100, 100, 100);
        doc.text('Interview Analysis Report', 14, 28);
        
        doc.setFontSize(10);
        doc.text(`Role: ${config.role} | Type: ${config.type} | Difficulty: ${config.difficulty}`, 14, 36);
        doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 42);
        
        doc.setLineWidth(0.5);
        doc.line(14, 46, 196, 46);

        // Performance Summary
        doc.setFontSize(12);
        doc.setTextColor(0, 0, 0);
        doc.text('Performance Summary', 14, 56);
        
        doc.autoTable({
          startY: 62,
          head: [['Metric', 'Value']],
          body: [
            ['Average Score', `${avgScore}/100`],
            ['Questions Answered', `${results.length}`],
            ['Completion Rate', `${Math.round((results.length / session.questions.length) * 100)}%`]
          ],
          theme: 'grid',
          headStyles: { fillColor: [79, 70, 229] }
        });

        // Question Analysis
        let currentY = doc.lastAutoTable.finalY + 14;
        doc.setFontSize(12);
        doc.text('Detailed Feedback', 14, currentY);
        
        results.forEach((r, i) => {
          doc.autoTable({
            startY: currentY + 6,
            head: [[`Q${i + 1}: ${r.question.question}`]],
            body: [
              [`Score: ${r.evaluation.score}/100`],
              [`Your Answer: ${r.answer}`],
              [`AI Feedback: ${r.evaluation.feedback}`]
            ],
            theme: 'grid',
            headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0] }
          });
          currentY = doc.lastAutoTable.finalY + 10;
        });
        
        if (reportData.recommendations?.length > 0) {
          doc.addPage();
          doc.setFontSize(12);
          doc.text('Recommendations', 14, 20);
          const recBody = reportData.recommendations.map(r => [r]);
          doc.autoTable({
            startY: 28,
            body: recBody,
            theme: 'striped'
          });
        }

        doc.save(`IntelliHire_Interview_Report_${config.role.replace(/\s+/g, '_')}.pdf`);
      } catch (err) {
        console.error('Failed to download report:', err);
      }
    };

    return (
      <div className="py-6 max-w-4xl mx-auto w-full fade-in space-y-8">
        
        {/* Results Hero banner */}
        <div className="bg-white dark:bg-[#121629] rounded-3xl p-6 md:p-10 border border-slate-200 dark:border-white/5 shadow-sm relative text-center flex flex-col items-center gap-6 overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-50 dark:bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative w-32 h-32 rounded-full border-[6px] flex flex-col items-center justify-center bg-white dark:bg-[#1a1f33] shadow-lg z-10"
               style={{ borderColor: scoreColor(avgScore) }}>
            <span className="text-4xl font-extrabold text-slate-800 dark:text-white font-sans">{avgScore}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest mt-1">/ 100</span>
          </div>

          <div className="space-y-2 relative z-10">
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white font-sans">Interview Complete!</h1>
            <p className="text-sm font-bold text-slate-500 dark:text-slate-400 tracking-wide">
              {config.role} <span className="text-slate-300 dark:text-slate-600">•</span> {config.type} <span className="text-slate-300 dark:text-slate-600">•</span> {config.difficulty}
            </p>
          </div>

          <div className="flex gap-4 flex-wrap justify-center mt-3 relative z-10">
            <motion.button 
              whileHover={{ scale: 1.04, y: -1 }}
              whileTap={{ scale: 0.96 }}
              onClick={downloadInterviewReport}
              className="flex items-center justify-center gap-2.5 py-3 px-6 rounded-xl bg-[#3b59df] hover:bg-[#2c45b8] text-white font-bold text-sm cursor-pointer shadow-md transition-colors"
            >
              <Download size={16} /> Download Report
            </motion.button>
            <motion.button 
              whileHover={{ scale: 1.04, y: -1 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => { setSession(null); setResults([]); setCurrentIndex(0); }}
              className="flex items-center justify-center gap-2.5 py-3 px-6 rounded-xl bg-white dark:bg-[#1a1f33] border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-[#252b43] text-slate-700 dark:text-slate-300 font-bold text-sm cursor-pointer transition-colors"
            >
              New Interview
            </motion.button>
          </div>
        </div>

        {/* Overall Summary Metrics */}
        {results.length > 0 && (() => {
          const avgConf = Math.round(results.reduce((a, c) => a + (c.evaluation?.confidenceScore || 0), 0) / results.length);
          const totalFillers = results.reduce((a, c) => a + (c.evaluation?.communicationMetrics?.fillerWords || 0), 0);
          return (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-[#121629] rounded-2xl p-5 border border-slate-200 dark:border-white/5 shadow-sm text-center">
                <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">Questions Answered</p>
                <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{results.length}</p>
              </div>
              <div className="bg-white dark:bg-[#121629] rounded-2xl p-5 border border-slate-200 dark:border-white/5 shadow-sm text-center">
                <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">Avg Confidence</p>
                <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{avgConf}%</p>
              </div>
              <div className="bg-white dark:bg-[#121629] rounded-2xl p-5 border border-slate-200 dark:border-white/5 shadow-sm text-center">
                <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">Filler Words Detected</p>
                <p className="text-2xl font-black text-amber-600 dark:text-amber-400">{totalFillers}</p>
              </div>
            </div>
          );
        })()}

        {/* Detailed Feedback Cards */}
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-50 dark:bg-indigo-500/10 rounded-lg flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <BarChart2 size={18} />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white font-sans">Detailed Feedback</h2>
          </div>

          {results.map((r, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="bg-white dark:bg-[#121629] rounded-2xl p-6 border border-slate-200 dark:border-white/5 shadow-sm space-y-5"
            >
              {/* Question Row */}
              <div className="flex items-start gap-4 pb-4 border-b border-slate-100 dark:border-white/5">
                <span className="w-8 h-8 rounded-full bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-extrabold text-xs shrink-0 font-sans">
                  Q{i + 1}
                </span>
                <p className="text-sm font-bold text-slate-800 dark:text-slate-200 leading-relaxed flex-1 mt-0.5">{r.question.question}</p>
                <span 
                  className="px-3.5 py-1.5 rounded-full text-xs font-black text-white shrink-0 shadow-sm"
                  style={{ backgroundColor: scoreColor(r.evaluation.score) }}
                >
                  {r.evaluation.score}/100
                </span>
              </div>

              {/* QA Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Your Answer */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#1a1f33] border border-slate-100 dark:border-white/5 relative">
                  <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-2 font-sans">Your Answer</span>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium italic">"{r.answer}"</p>
                </div>

                {/* Feedback */}
                <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20">
                  <span className="text-[10px] font-black text-indigo-500 dark:text-indigo-400 uppercase tracking-widest block mb-2 font-sans">AI Feedback</span>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium">{r.evaluation.feedback}</p>
                  
                  {r.evaluation.strengths?.length > 0 && (
                    <div className="mt-4">
                      <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest block font-sans">✓ Strengths</span>
                      <ul className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 space-y-1 font-medium pl-1">
                        {r.evaluation.strengths.map((s, idx) => <li key={idx}>• {s}</li>)}
                      </ul>
                    </div>
                  )}

                  {r.evaluation.weaknesses?.length > 0 && (
                    <div className="mt-4">
                      <span className="text-[10px] font-black text-rose-600 dark:text-rose-400 uppercase tracking-widest block font-sans">⚠️ Areas for Improvement</span>
                      <ul className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 space-y-1 font-medium pl-1">
                        {r.evaluation.weaknesses.map((w, idx) => <li key={idx}>• {w}</li>)}
                      </ul>
                    </div>
                  )}

                  {r.evaluation.suggestedAnswer && (
                    <div className="mt-4">
                      <span className="text-[10px] font-black text-indigo-500 dark:text-indigo-400 uppercase tracking-widest block font-sans">💡 Suggested Better Answer</span>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed mt-1.5 font-medium font-sans border-l-2 border-indigo-200 dark:border-indigo-500/30 pl-2.5 py-0.5">{r.evaluation.suggestedAnswer}</p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER — Active Interview screen
  // ═══════════════════════════════════════════════════════════════════════════
  const combinedTranscript = (finalTranscript + liveTranscript).trim();
  const progress = ((currentIndex) / 10) * 100;

  return (
    <div className="flex flex-col h-[calc(100vh-80px)] max-w-4xl mx-auto w-full py-4 gap-4 fade-in">

      {/* Top Details panel */}
      <div className="bg-white dark:bg-[#121629] rounded-2xl p-4 border border-slate-200 dark:border-white/5 flex items-center justify-between shadow-sm">
        <div className="flex gap-2.5">
          <span className="px-3.5 py-1.5 rounded-xl text-xs font-black bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            {config.type}
          </span>
          <span className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-slate-50 dark:bg-[#1a1f33] border border-slate-100 dark:border-white/10 text-slate-600 dark:text-slate-400">
            {config.role}
          </span>
          <span className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-slate-50 dark:bg-[#1a1f33] border border-slate-100 dark:border-white/10 text-slate-600 dark:text-slate-400">
            {config.difficulty}
          </span>
        </div>
        
        {/* Progress tracker */}
        <div className="flex items-center gap-4">
          <div className="w-28 h-2 bg-slate-100 dark:bg-[#1a1f33] rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-indigo-500"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            />
          </div>
          <span className="text-xs font-extrabold text-slate-500 dark:text-slate-400 font-sans tracking-wide">
            {currentIndex + 1} / 10
          </span>
          {results.length > 0 && !isEvaluating && (
            <motion.button
              whileHover={{ scale: 1.04, y: -1 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                stopListening();
                if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                setSession(prev => ({ ...prev, finished: true }));
              }}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition-colors cursor-pointer shadow-sm"
            >
              Finish & View Feedback
            </motion.button>
          )}
        </div>
      </div>

      {/* Dialogue chat logs */}
      <div className="flex-1 overflow-y-auto px-1 space-y-6 scrollbar-thin">
        <AnimatePresence>
          {results.map((r, idx) => (
            <div key={idx} className="space-y-4">
              {/* AI question bubble */}
              <motion.div
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-end gap-3 max-w-[80%]"
              >
                <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
                  <Bot size={16} />
                </div>
                <div className="p-4 rounded-2xl bg-white dark:bg-[#121629] border border-slate-100 dark:border-white/5 text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed shadow-sm relative rounded-bl-sm">
                  <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1">IntelliHire AI</span>
                  {r.question.question}
                </div>
              </motion.div>

              {/* User answer bubble */}
              <motion.div
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-end gap-3 max-w-[80%] ml-auto flex-row-reverse"
              >
                <div className="w-8 h-8 rounded-full bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center text-white font-extrabold shrink-0 shadow-sm">
                  T
                </div>
                <div className="p-4 rounded-2xl bg-indigo-600 dark:bg-indigo-500 text-sm font-medium text-white leading-relaxed shadow-sm relative rounded-br-sm text-right">
                  <span className="text-[9px] font-black text-indigo-200 dark:text-indigo-100 uppercase tracking-widest block mb-1 text-right">You</span>
                  {r.answer}
                </div>
              </motion.div>

              {/* Recorded indicator (scores deferred until end of interview) */}
              <div className="flex justify-end pr-11">
                <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                  ✓ Answer recorded (detailed score & feedback at end)
                </span>
              </div>
            </div>
          ))}
        </AnimatePresence>

        {/* Current Active AI question */}
        {!isEvaluating && (
          <motion.div
            key={`q-${currentIndex}`}
            initial={{ opacity: 0, x: -15 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-end gap-3 max-w-[80%]"
          >
            <div className={`w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0 relative ${isAiSpeaking ? 'animate-[pulse_1s_infinite]' : ''}`}>
              <Bot size={16} />
              {isAiSpeaking && <span className="absolute inset-0 rounded-full border border-indigo-300 dark:border-indigo-500/50" />}
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#121629] border border-slate-100 dark:border-white/5 text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed shadow-sm relative rounded-bl-sm">
              <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1">IntelliHire AI</span>
              {session.questions[currentIndex]?.question}
              
              {isAiSpeaking && (
                <div className="flex items-end gap-0.5 mt-3 h-4">
                  {[...Array(5)].map((_, i) => (
                    <motion.span
                      key={i}
                      className="w-0.5 bg-indigo-400 dark:bg-indigo-500 rounded-full"
                      animate={{ height: ['4px', `${12 + i * 2}px`, '4px'] }}
                      transition={{ repeat: Infinity, duration: 0.4 + i * 0.08, ease: 'easeInOut' }}
                    />
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Evaluating State Loader */}
        {isEvaluating && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-3 pl-11 text-slate-500 dark:text-slate-400 text-sm font-medium tracking-wide"
          >
            <div className="flex gap-1.5 items-center">
              {[0, 1, 2].map(i => (
                <motion.span
                  key={i}
                  className="w-1.5 h-1.5 rounded-full bg-indigo-400 dark:bg-indigo-500"
                  animate={{ y: [0, -6, 0] }}
                  transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.15 }}
                />
              ))}
            </div>
            <span>Saving answer & preparing next question…</span>
          </motion.div>
        )}

        <div ref={scrollRef} />
      </div>

      {/* Voice controls & Transcript panel */}
      <div className="bg-white dark:bg-[#121629] rounded-2xl p-5 border border-slate-200 dark:border-white/5 flex flex-col items-center gap-4 shadow-sm">
        
        {/* Live Transcript Display (stays visible even during TTS so user can type anytime) */}
        <AnimatePresence>
          {!isEvaluating ? (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="w-full flex flex-col gap-3"
            >
              <textarea
                value={finalTranscript + (liveTranscript ? (finalTranscript ? ' ' : '') + liveTranscript : '')}
                onChange={(e) => {
                  setFinalTranscript(e.target.value);
                  finalTranscriptRef.current = e.target.value;
                }}
                disabled={isEvaluating}
                placeholder={isListening ? "Listening in real time... Your words appear here as you speak (auto-submits after 6s pause)." : "Speak your answer or type it here."}
                className={`w-full bg-slate-50 dark:bg-[#1a1f33] border border-slate-200 dark:border-white/10 rounded-xl px-5 py-4 text-slate-800 dark:text-slate-200 text-sm min-h-[100px] focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-medium resize-y ${isListening ? 'bg-indigo-50/70 dark:bg-indigo-500/10 border-indigo-400' : ''}`}
              />
              <div className="flex items-center justify-between gap-3">
                {isAiSpeaking ? (
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                      isAiSpeakingRef.current = false;
                      setIsAiSpeaking(false);
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#1a1f33] border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#252b43] cursor-pointer transition-colors"
                  >
                    Skip AI Voice
                  </motion.button>
                ) : <div />}
                <motion.button
                  whileHover={(!isListening && !finalTranscript) || isEvaluating ? {} : { scale: 1.03, y: -1 }}
                  whileTap={(!isListening && !finalTranscript) || isEvaluating ? {} : { scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                  onClick={() => {
                    if (isAiSpeaking && 'speechSynthesis' in window) {
                      window.speechSynthesis.cancel();
                      isAiSpeakingRef.current = false;
                      setIsAiSpeaking(false);
                    }
                    submitAnswer();
                  }}
                  disabled={(!isListening && !finalTranscript) || isEvaluating}
                  className="px-6 py-2.5 rounded-xl bg-[#3b59df] hover:bg-[#2c45b8] text-white font-bold text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow-md cursor-pointer"
                >
                  {isListening ? 'Send Answer' : 'Submit Typed Answer'}
                </motion.button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Mic control Orb and Waveforms */}
        <div className="flex flex-col items-center gap-3">
          <motion.div 
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 420, damping: 20 }}
            onClick={() => {
              if (isListening) stopListening();
              else startListening();
            }}
            className={`relative w-16 h-16 rounded-full flex items-center justify-center transition-colors duration-300 cursor-pointer ${isListening ? 'bg-indigo-50 dark:bg-indigo-500/10 border-2 border-indigo-400 dark:border-indigo-500 shadow-md' : 'bg-slate-100 dark:bg-[#1a1f33] border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-200 dark:hover:border-indigo-500/30'}`}
          >
            {isListening && (
              <>
                <span className="absolute inset-0 border-2 border-indigo-400 dark:border-indigo-500 rounded-full animate-ping opacity-75" />
              </>
            )}
            <Mic size={24} className={isListening ? 'text-indigo-600 dark:text-indigo-400' : ''} />
          </motion.div>

          {/* Dynamic Audio waveforms */}
          <div className="flex items-center gap-0.5 h-8 mt-1.5">
            {barHeights.map((h, i) => (
              <span
                key={i}
                className="w-0.5 bg-indigo-500 dark:bg-indigo-400 rounded-full transition-all duration-75"
                style={{ height: `${h}px`, opacity: isListening ? 0.75 + Math.random() * 0.25 : 0.2 }}
              />
            ))}
          </div>

          {/* Micro status label */}
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 tracking-wide mt-1">
            {isAiSpeaking && '🔊 AI is speaking…'}
            {isListening && !isAiSpeaking && (silenceCountdown ? `🎙️ Pause detected — auto-submitting in ${silenceCountdown}s…` : '🎙️ Listening live — speak your answer')}
            {isEvaluating && '⏳ Saving answer & loading next question…'}
            {!isAiSpeaking && !isListening && !isEvaluating && '⏳ Preparing…'}
          </p>
        </div>
      </div>
    </div>
  );
}
