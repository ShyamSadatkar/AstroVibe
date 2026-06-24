/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Moon, 
  Sun, 
  User, 
  Compass, 
  Target, 
  BookOpen, 
  Users, 
  Download, 
  Share2, 
  Plus, 
  MapPin, 
  Clock, 
  Calendar,
  ChevronRight,
  TrendingUp,
  Brain,
  Wallet,
  Briefcase,
  Heart,
  X,
  ExternalLink,
  Copy,
  Check,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Loader2
} from 'lucide-react';
import { ThemeProvider, useTheme } from './hooks/useTheme';
import { cn, formatDate } from './lib/utils';
import { BirthData, PredictionReport, Goal, JournalEntry, FiveYearPrediction, Language } from './types';
import { geminiService } from './services/geminiService';
import { generatePDF } from './services/pdfService';
import ReactMarkdown from 'react-markdown';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';

// --- Sub-Components ---

const Header = ({ onToggleTheme, theme, userContext }: { onToggleTheme: () => void, theme: string, userContext?: BirthData }) => (
  <header className="h-16 bg-sidebar/50 border-b border-white/5 px-8 flex items-center justify-between sticky top-0 z-50 backdrop-blur-md">
    <div className="flex flex-col">
      <h1 className="text-sm font-semibold text-slate-400">
        {userContext?.name ? `Insights for ${userContext.name}` : "Cosmic Guidance"}
      </h1>
      {userContext?.dob && (
        <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">
          {userContext.dob} • {userContext.time} • {userContext.place}
        </p>
      )}
    </div>
    <div className="flex items-center gap-4">
      <button 
        onClick={onToggleTheme}
        className="p-2 rounded-lg bg-slate-800 border border-slate-700 hover:bg-slate-700 transition-colors"
      >
        {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-slate-400" />}
      </button>
      <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
        <User className="w-4 h-4" />
      </div>
    </div>
  </header>
);

const Sidebar = ({ activeTab, setActiveTab }: { activeTab: string, setActiveTab: (t: string) => void }) => (
  <aside className="hidden lg:flex w-64 bg-sidebar border-r border-white/5 flex-col shrink-0">
    <div className="p-6 flex items-center gap-3">
      <div className="w-8 h-8 rounded-full bg-astro-purple flex items-center justify-center">
        <Sparkles className="w-5 h-5 text-white" />
      </div>
      <span className="font-bold text-lg tracking-tight text-white uppercase italic">Astra Vue</span>
    </div>
    <nav className="flex-1 px-4 space-y-1">
      {[
        { id: 'dashboard', icon: Compass, label: 'Dashboard' },
        { id: 'fiveyear', icon: TrendingUp, label: '5-Year Vision' },
        { id: 'growth', icon: Target, label: 'Growth' },
        { id: 'journal', icon: BookOpen, label: 'Journal' },
        { id: 'community', icon: Users, label: 'Community' },
      ].map((tab) => (
        <button
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={cn(
            "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300",
            activeTab === tab.id 
              ? "bg-astro-purple/10 text-astro-gold" 
              : "text-slate-400 hover:bg-slate-800"
          )}
        >
          <tab.icon className="w-5 h-5" />
          <span className="font-medium">{tab.label}</span>
        </button>
      ))}
    </nav>
    <div className="p-4 border-t border-white/5">
      <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700">
        <div className="text-[10px] text-slate-500 uppercase font-black mb-2 tracking-widest">Daily Spirit</div>
        <div className="h-1.5 bg-slate-700 rounded-full mb-2 overflow-hidden">
          <div className="h-full bg-astro-purple w-3/4"></div>
        </div>
        <div className="text-[9px] text-slate-400 font-bold">75% — Level 4</div>
      </div>
    </div>
  </aside>
);

const Navigation = ({ activeTab, setActiveTab }: { activeTab: string, setActiveTab: (t: string) => void }) => (
  <nav className="lg:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center justify-around w-[90%] max-w-md px-2 py-3 bg-sidebar/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl">
    {[
      { id: 'dashboard', icon: Compass, label: 'Destiny' },
      { id: 'fiveyear', icon: TrendingUp, label: '5-Year' },
      { id: 'growth', icon: Target, label: 'Growth' },
      { id: 'journal', icon: BookOpen, label: 'Journal' },
      { id: 'community', icon: Users, label: 'Support' },
    ].map((tab) => (
      <button
        key={tab.id}
        onClick={() => setActiveTab(tab.id)}
        className={cn(
          "flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition-all duration-300",
          activeTab === tab.id ? "text-astro-gold" : "text-slate-500"
        )}
      >
        <tab.icon className="w-5 h-5" />
        <span className="text-[9px] font-bold uppercase tracking-widest">{tab.label}</span>
      </button>
    ))}
  </nav>
);

// --- Main App Logic ---

const MainContent = () => {
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState('entry');
  const [loading, setLoading] = useState(false);
  const [birthData, setBirthData] = useState<BirthData>({
    name: '',
    dob: '',
    time: '',
    place: ''
  });
  const [report, setReport] = useState<PredictionReport | null>(null);
  const [goals, setGoals] = useState<Goal[]>([
    { id: '1', title: 'Daily Meditation', progress: 65, category: 'health' },
    { id: '2', title: 'Financial Planning', progress: 40, category: 'finance' },
  ]);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [meditating, setMeditating] = useState(false);
  const [meditationTime, setMeditationTime] = useState(0);

  // 5-Year Multilingual Predictor states
  const [fiveYearPrediction, setFiveYearPrediction] = useState<FiveYearPrediction | null>(null);
  const [fiveYearLoading, setFiveYearLoading] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<Language>('en');
  const [downloadingLanguage, setDownloadingLanguage] = useState<Language | null>(null);
  const [fiveYearCopied, setFiveYearCopied] = useState(false);

  // Audio Prophecy States
  const [audioData, setAudioData] = useState<Record<Language, { audioBase64: string; scriptText: string } | null>>({
    en: null,
    hi: null,
    mr: null
  });
  const [audioLoading, setAudioLoading] = useState<Record<Language, boolean>>({
    en: false,
    hi: false,
    mr: false
  });
  const [activeAudioLanguage, setActiveAudioLanguage] = useState<Language | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  // PDF Assistant States
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [downloadPreviewUrl, setDownloadPreviewUrl] = useState<string | null>(null);
  const [downloadingReportName, setDownloadingReportName] = useState('');
  const [downloadingElementId, setDownloadingElementId] = useState('');

  const reportRef = useRef<HTMLDivElement>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await geminiService.generateAstrologicalReport(birthData);
      setReport(res);
      setActiveTab('dashboard');
    } catch (error) {
      console.error(error);
      alert("Failed to generate report. Please check your Gemini API key.");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateFiveYear = async () => {
    setFiveYearLoading(true);
    try {
      const res = await geminiService.generateFiveYearPrediction(birthData, selectedLanguage);
      setFiveYearPrediction(res);
    } catch (error) {
      console.error(error);
      alert("Failed to calculate 5-year predictions. Please verify your connection & API key.");
    } finally {
      setFiveYearLoading(false);
    }
  };

  const handleCopyFiveYearReport = () => {
    if (!fiveYearPrediction) return;
    
    const formattedText = `
=============================================
5-YEAR CELESTIAL PROPHECY REPORT: ${birthData.name}
=============================================
Dob: ${birthData.dob} | Time: ${birthData.time} | Place: ${birthData.place}
Language: ${selectedLanguage.toUpperCase()}

[5-YEAR CELESTIAL SUMMARY]
${fiveYearPrediction.summary}

[YEAR-BY-YEAR FORECAST]

Year 1: Starting Phase
${fiveYearPrediction.year1}

Year 2: Shift & Growth
${fiveYearPrediction.year2}

Year 3: Peak Alignment
${fiveYearPrediction.year3}

Year 4: Consolidation
${fiveYearPrediction.year4}

Year 5: Destiny Peak
${fiveYearPrediction.year5}

[REMEDIES & GUIDELINES]
${fiveYearPrediction.remedies}

---------------------------------------------
Generated by Astra Vue - Cosmic Horizon Map
---------------------------------------------
`.trim();

    navigator.clipboard.writeText(formattedText)
      .then(() => {
        setFiveYearCopied(true);
        setTimeout(() => setFiveYearCopied(false), 2000);
      })
      .catch((err) => {
        console.error("Failed to copy report text:", err);
      });
  };

  const handlePlayAudioInLanguage = async (lang: Language) => {
    // If we are already playing this language, toggle play/pause
    if (activeAudioLanguage === lang && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play();
        setIsPlaying(true);
      }
      return;
    }

    // Stop any currently playing audio
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      setIsPlaying(false);
      setActiveAudioLanguage(null);
    }

    // Check if we already have the audio data cached
    let base64 = audioData[lang]?.audioBase64;
    
    // If not cached, let's generate it
    if (!base64) {
      setAudioLoading(prev => ({ ...prev, [lang]: true }));
      try {
        let currentPrediction = fiveYearPrediction;
        
        // Ensure prediction in this language is ready or load it
        if (!currentPrediction || currentPrediction.language !== lang) {
          setSelectedLanguage(lang);
          const res = await geminiService.generateFiveYearPrediction(birthData, lang);
          setFiveYearPrediction(res);
          currentPrediction = res;
        }

        const audioResult = await geminiService.generateFiveYearAudio(birthData, currentPrediction, lang);
        setAudioData(prev => ({ ...prev, [lang]: audioResult }));
        base64 = audioResult.audioBase64;
      } catch (err) {
        console.error("Audio generation error:", err);
        alert("Unable to generate audio voiceover for " + lang.toUpperCase() + ". Please verify your API key connection.");
        setAudioLoading(prev => ({ ...prev, [lang]: false }));
        return;
      } finally {
        setAudioLoading(prev => ({ ...prev, [lang]: false }));
      }
    }

    if (base64) {
      try {
        // Convert to blob and create Object URL
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: 'audio/wav' });
        const url = URL.createObjectURL(blob);
        
        const audio = new Audio(url);
        audioRef.current = audio;
        
        audio.onended = () => {
          setIsPlaying(false);
          setActiveAudioLanguage(null);
        };

        audio.play();
        setIsPlaying(true);
        setActiveAudioLanguage(lang);
      } catch (err) {
        console.error("Audio playback instantiation error:", err);
      }
    }
  };

  const handleDownloadAudio = (lang: Language) => {
    const data = audioData[lang];
    if (!data) return;
    
    const base64 = data.audioBase64;
    const reportName = `${birthData.name.replace(/\s+/g, '_')}_5_Year_Audio_Prophecy_${lang.toUpperCase()}.wav`;
    
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: 'audio/wav' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = reportName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadInLanguage = async (lang: Language) => {
    setDownloadingLanguage(lang);
    try {
      let currentPrediction = fiveYearPrediction;
      
      // On-demand generation if language is different or hasn't been fetched yet
      if (!currentPrediction || currentPrediction.language !== lang) {
        setSelectedLanguage(lang);
        const res = await geminiService.generateFiveYearPrediction(birthData, lang);
        setFiveYearPrediction(res);
        currentPrediction = res;
      }
      
      const reportName = `${birthData.name}_5_Year_Prophecy_Report_${lang.toUpperCase()}`;
      setDownloadingReportName(reportName);
      setDownloadingElementId('fiveyear-pdf-print-root');
      setDownloadPreviewUrl(null); // Show loading inside helper dialog
      setDownloadModalOpen(true);

      // Wait brief moments for React to apply state updates and populate the hidden print node fully
      setTimeout(async () => {
        try {
          const imgData = await generatePDF('fiveyear-pdf-print-root', reportName);
          if (imgData) {
            setDownloadPreviewUrl(imgData);
          }
        } catch (err) {
          console.error("PDF generator helper error:", err);
        }
      }, 700);

    } catch (error) {
      console.error("Failed to generate language-specific PDF:", error);
      alert("An error occurred during multi-language compilation. Please try again.");
    } finally {
      setDownloadingLanguage(null);
    }
  };

  const handleDownload = async () => {
    try {
      const reportName = `${birthData.name}_Destiny_Report`;
      setDownloadingReportName(reportName);
      setDownloadingElementId('report-content');
      setDownloadPreviewUrl(null); // Show loading inside helper dialog
      setDownloadModalOpen(true);

      setTimeout(async () => {
        try {
          const imgData = await generatePDF('report-content', reportName);
          if (imgData) {
            setDownloadPreviewUrl(imgData);
          }
        } catch (err) {
          console.error("PDF generator core error:", err);
        }
      }, 400);
    } catch (error) {
      console.error("Failed to prepare destiny document:", error);
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'AstroVibe Report',
        text: `Check out my destiny report from AstroVibe! My affirmation today: ${report?.dailyAffirmation}`,
        url: window.location.href
      });
    } else {
      alert("Sharing is not supported on this browser.");
    }
  };

  const startMeditation = () => {
    setMeditating(true);
    setMeditationTime(0);
    const interval = setInterval(() => {
      setMeditationTime(prev => prev + 1);
    }, 1000);
    setTimeout(() => {
      clearInterval(interval);
      setMeditating(false);
      alert("Session completed. You feel peaceful.");
    }, 300000); // 5 mins
  };

  return (
    <div className="flex h-screen bg-astro-dark text-slate-200 font-sans overflow-hidden">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <Header onToggleTheme={toggleTheme} theme={theme} userContext={birthData.name ? birthData : undefined} />
        
        <div className="flex-1 overflow-y-auto p-4 md:p-8 relative">
          <div className="atmosphere fixed inset-0 pointer-events-none opacity-20">
            <div className="absolute top-[10%] left-[20%] w-[500px] h-[500px] bg-astro-purple/20 rounded-full blur-[120px]" />
            <div className="absolute bottom-[10%] right-[20%] w-[400px] h-[400px] bg-indigo-500/10 rounded-full blur-[100px]" />
          </div>

          <div className="max-w-6xl mx-auto relative z-10">
            <AnimatePresence mode="wait">
              {activeTab === 'entry' && (
                <motion.div
                  key="entry"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.05 }}
                  className="flex flex-col items-center justify-center min-h-[80vh] gap-12"
                >
                  <div className="text-center space-y-6">
                    <motion.div 
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      className="inline-block px-4 py-1.5 rounded-full bg-astro-purple/10 border border-astro-purple/20 text-astro-gold text-[10px] font-bold uppercase tracking-[0.3em] mb-4"
                    >
                      Precision Vedic Analytics
                    </motion.div>
                    <h2 className="text-6xl md:text-8xl font-serif italic text-white leading-[0.9]">
                      Astra <br />
                      <span className="text-astro-gold not-italic font-bold tracking-tighter">Vue</span>
                    </h2>
                    <p className="text-slate-400 max-w-md mx-auto text-sm leading-relaxed">
                      Sync your individual destiny with the rhythm of the stars through 100% accurate celestial predictions.
                    </p>
                  </div>

                  <form onSubmit={handleGenerate} className="w-full max-w-md space-y-6 p-8 bg-slate-800/40 rounded-[32px] border border-white/5 backdrop-blur-xl">
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 px-1">Full Identity</label>
                        <input 
                          required
                          type="text" 
                          placeholder="Name"
                          className="w-full bg-slate-900/50 border border-white/5 rounded-xl px-4 py-3 placeholder:text-slate-600 focus:ring-1 focus:ring-astro-gold outline-none transition-all text-sm"
                          value={birthData.name}
                          onChange={e => setBirthData({...birthData, name: e.target.value})}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 px-1">Birth Date</label>
                          <input 
                            required
                            type="date" 
                            className="w-full bg-slate-900/50 border border-white/5 rounded-xl px-4 py-3 focus:ring-1 focus:ring-astro-gold outline-none transition-all text-sm"
                            value={birthData.dob}
                            onChange={e => setBirthData({...birthData, dob: e.target.value})}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 px-1">Birth Time</label>
                          <input 
                            required
                            type="time" 
                            className="w-full bg-slate-900/50 border border-white/5 rounded-xl px-4 py-3 focus:ring-1 focus:ring-astro-gold outline-none transition-all text-sm"
                            value={birthData.time}
                            onChange={e => setBirthData({...birthData, time: e.target.value})}
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 px-1">Birth Place</label>
                        <input 
                          required
                          type="text" 
                          placeholder="City, Country"
                          className="w-full bg-slate-900/50 border border-white/5 rounded-xl px-4 py-3 placeholder:text-slate-600 focus:ring-1 focus:ring-astro-gold outline-none transition-all text-sm"
                          value={birthData.place}
                          onChange={e => setBirthData({...birthData, place: e.target.value})}
                        />
                      </div>
                    </div>
                    <button 
                      disabled={loading}
                      className="w-full bg-astro-purple hover:bg-indigo-500 text-white font-bold py-4 rounded-xl shadow-2xl shadow-indigo-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 text-sm uppercase tracking-widest"
                    >
                      {loading ? <Sparkles className="w-5 h-5 animate-spin" /> : <>Calculate Destinies</>}
                    </button>
                  </form>
                </motion.div>
              )}

              {activeTab === 'dashboard' && report && (
                <motion.div
                  key="dashboard"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="grid grid-cols-12 gap-6 pb-24"
                  id="report-content"
                >
                  {/* Top Forecast Row */}
                  <section className="col-span-12 lg:col-span-8 bg-slate-800/40 rounded-[32px] border border-white/5 p-8 flex flex-col gap-8 shadow-sm">
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <h2 className="text-2xl font-bold text-white tracking-tight">Cosmic Forecast</h2>
                        <p className="text-sm text-slate-400 italic">"A period of alignment and unexpected professional clarity."</p>
                      </div>
                      <div className="flex gap-2 bg-slate-900/50 p-1 rounded-xl border border-white/5">
                        {['Daily', 'Weekly', 'Monthly'].map(period => (
                          <button key={period} className={cn("px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all", period === 'Daily' ? "bg-astro-purple text-white" : "text-slate-500 hover:text-slate-300")}>
                            {period}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {[
                        { label: 'Career', color: 'text-indigo-400', bg: 'bg-indigo-400/10', border: 'border-indigo-400/20', content: report.careerGoals },
                        { label: 'Health', color: 'text-emerald-400', bg: 'bg-emerald-400/10', border: 'border-emerald-400/20', content: report.healthGuidance },
                        { label: 'Wealth', color: 'text-amber-400', bg: 'bg-amber-400/10', border: 'border-amber-400/20', content: report.financialStability },
                      ].map(card => (
                        <div key={card.label} className={cn("p-5 rounded-2xl border flex flex-col gap-2", card.bg, card.border)}>
                          <div className={cn("text-[10px] font-black uppercase tracking-[0.2em]", card.color)}>{card.label}</div>
                          <div className="text-sm text-slate-200 leading-relaxed line-clamp-4 overflow-hidden">
                            <ReactMarkdown>{card.content}</ReactMarkdown>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Right Affirmation Side */}
                  <section className="col-span-12 lg:col-span-4 flex flex-col gap-6">
                    <div className="bg-gradient-to-br from-indigo-900/40 to-slate-800/40 rounded-[32px] border border-indigo-500/20 p-8 flex flex-col justify-center gap-4 flex-1">
                      <div className="w-10 h-10 rounded-full bg-astro-gold/20 flex items-center justify-center">
                        <Sparkles className="w-5 h-5 text-astro-gold" />
                      </div>
                      <h3 className="text-[10px] font-black text-astro-gold uppercase tracking-[0.3em]">Absolute Affirmation</h3>
                      <p className="text-xl font-serif italic text-white leading-snug">"{report.dailyAffirmation}"</p>
                    </div>

                    <div className="bg-slate-800/40 rounded-[32px] border border-white/5 p-8 flex flex-col gap-4">
                      <div className="flex justify-between items-center">
                        <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Share Insights</h3>
                        <div className="flex gap-2">
                           <button onClick={handleDownload} className="p-2 rounded-lg bg-slate-900/50 text-slate-400 hover:text-white transition-colors border border-white/5">
                            <Download className="w-4 h-4" />
                          </button>
                          <button onClick={handleShare} className="p-2 rounded-lg bg-astro-purple text-white hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-500/20">
                            <Share2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">Your destiny snapshot is ready. Export as high-fidelity PDF or share celestial vibes with your circle.</p>
                    </div>
                  </section>

                  {/* Lower Analysis Strip */}
                  <section className="col-span-12 lg:col-span-5 bg-slate-800/40 rounded-[32px] border border-white/5 p-8 space-y-6">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-red-400/10 text-red-400 rounded-lg">
                        <Target className="w-5 h-5" />
                      </div>
                      <h2 className="text-sm font-black uppercase tracking-widest text-slate-400">Essential Remedies</h2>
                    </div>
                    <div className="space-y-4">
                      <div className="p-4 bg-slate-900/50 border border-white/5 rounded-2xl flex items-start gap-4">
                        <div className="w-8 h-8 rounded-full bg-astro-purple/20 flex items-center justify-center shrink-0">
                           <Sparkles className="w-4 h-4 text-astro-gold" />
                        </div>
                        <div className="markdown-body text-xs leading-relaxed">
                          <ReactMarkdown>{report.remedies}</ReactMarkdown>
                        </div>
                      </div>
                    </div>
                  </section>

                  <section className="col-span-12 lg:col-span-7 bg-slate-800/40 rounded-[32px] border border-white/5 p-8 flex flex-col md:flex-row gap-8">
                     <div className="flex-1 space-y-6">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-indigo-400/10 text-indigo-400 rounded-lg">
                            <Brain className="w-5 h-5" />
                          </div>
                          <h2 className="text-sm font-black uppercase tracking-widest text-slate-400">Personality Essence</h2>
                        </div>
                        <div className="markdown-body text-xs leading-relaxed max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                           <ReactMarkdown>{report.personality}</ReactMarkdown>
                        </div>
                     </div>
                     <div className="w-full md:w-48 flex flex-col items-center justify-center gap-4 bg-slate-900/40 rounded-2xl border border-white/5 p-6">
                        <div className="relative w-24 h-24 flex items-center justify-center">
                           <svg className="absolute w-full h-full -rotate-90" viewBox="0 0 36 36">
                              <path className="text-slate-800" strokeDasharray="100, 100" strokeWidth="3" stroke="currentColor" fill="transparent" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"/>
                              <path className="text-astro-purple" strokeDasharray="85, 100" strokeLinecap="round" strokeWidth="3" stroke="currentColor" fill="transparent" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"/>
                           </svg>
                           <span className="text-lg font-black text-white">85%</span>
                        </div>
                        <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest text-center">Alignment Score</div>
                     </div>
                  </section>
                </motion.div>
              )}

              {activeTab === 'growth' && (
                <motion.div
                  key="growth"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="grid grid-cols-12 gap-6 pb-24"
                >
                  <section className="col-span-12 lg:col-span-7 bg-slate-800/40 rounded-[32px] border border-white/5 p-12 text-center relative overflow-hidden flex flex-col items-center gap-8">
                     <AnimatePresence>
                        {meditating && (
                          <motion.div 
                            className="absolute inset-0 bg-astro-purple/10 pointer-events-none"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                          />
                        )}
                     </AnimatePresence>
                     <div className="relative z-10 w-32 h-32 rounded-full bg-slate-900 border border-white/10 flex items-center justify-center scale-110 shadow-2xl">
                        <Brain className={cn("w-12 h-12 text-astro-gold transition-all duration-1000", meditating ? "rotate-180" : "")} />
                     </div>
                     <div className="relative z-10 space-y-2">
                        <h3 className="text-3xl font-serif text-white">{meditating ? "Aligning..." : "Solar Plexus Grounding"}</h3>
                        <p className="text-slate-400 text-sm max-w-xs mx-auto italic">
                           A 5-minute session to center your energy based on your Saturn transit.
                        </p>
                     </div>
                     <div className="relative z-10 w-full max-w-xs h-1 px-8">
                        {meditating && (
                           <div className="text-5xl font-mono text-astro-gold tracking-tighter mb-4">
                              {Math.floor(meditationTime / 60)}:{String(meditationTime % 60).padStart(2, '0')}
                           </div>
                        )}
                        {!meditating ? (
                           <button onClick={startMeditation} className="bg-astro-purple hover:bg-indigo-500 text-white font-bold px-12 py-4 rounded-xl transition-all shadow-xl shadow-indigo-500/20 text-xs uppercase tracking-widest w-full">Start Meditation</button>
                        ) : (
                           <button onClick={() => setMeditating(false)} className="text-slate-500 hover:text-slate-300 text-[10px] font-black uppercase tracking-widest">End Session</button>
                        )}
                     </div>
                  </section>

                  <section className="col-span-12 lg:col-span-5 flex flex-col gap-6">
                    <div className="bg-slate-800/40 rounded-[32px] border border-white/5 p-8 flex-1 space-y-6">
                       <h3 className="text-sm font-black uppercase tracking-widest text-slate-500">Daily Trajectory</h3>
                       <div className="space-y-6 lg:pt-4">
                          {goals.map(goal => (
                             <div key={goal.id} className="space-y-2">
                                <div className="flex justify-between items-center">
                                   <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{goal.title}</span>
                                   <span className="text-[10px] font-mono text-astro-gold">{goal.progress}%</span>
                                </div>
                                <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden border border-white/5">
                                   <motion.div className="h-full bg-astro-purple" initial={{ width: 0 }} animate={{ width: `${goal.progress}%` }} />
                                </div>
                             </div>
                          ))}
                       </div>
                    </div>
                    <div className="bg-slate-800/40 rounded-[32px] border border-white/5 p-8 flex items-center justify-between text-center">
                       <div className="space-y-1">
                          <div className="text-2xl font-black text-indigo-400">14</div>
                          <div className="text-[9px] font-black uppercase tracking-widest text-slate-500">Goals Met</div>
                       </div>
                       <div className="w-px h-8 bg-white/5" />
                       <div className="space-y-1">
                          <div className="text-2xl font-black text-emerald-400">128</div>
                          <div className="text-[9px] font-black uppercase tracking-widest text-slate-500">Mindful Min</div>
                       </div>
                       <div className="w-px h-8 bg-white/5" />
                       <div className="space-y-1">
                          <div className="text-2xl font-black text-astro-gold">3</div>
                          <div className="text-[9px] font-black uppercase tracking-widest text-slate-500">Day Streak</div>
                       </div>
                    </div>
                  </section>
                </motion.div>
              )}

              {activeTab === 'journal' && (
                <motion.div
                  key="journal"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="grid grid-cols-1 gap-6 pb-24"
                >
                  <div className="flex items-center justify-between px-2">
                    <h2 className="text-3xl font-serif text-white">Daily Reflection</h2>
                    <span className="text-[10px] font-black font-mono text-slate-500 uppercase tracking-widest">{formatDate(new Date())}</span>
                  </div>

                  <div className="bg-slate-800/40 rounded-[32px] border border-white/5 p-8 space-y-6">
                    <textarea 
                      placeholder="Transcribe your morning thoughts..."
                      className="w-full min-h-[300px] bg-transparent text-xl font-serif italic text-white placeholder:text-slate-700 outline-none resize-none"
                    />
                    <div className="flex items-center justify-between border-t border-white/5 pt-6">
                      <div className="flex gap-2">
                         {['Grounding', 'Flow', 'Spark', 'Shadow'].map(mood => (
                           <button key={mood} className="px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest bg-slate-900/50 text-slate-500 hover:text-astro-gold hover:border-astro-gold/30 transition-all border border-white/5">
                              {mood}
                           </button>
                         ))}
                      </div>
                      <button className="bg-astro-purple hover:bg-indigo-500 text-white font-bold px-10 py-3 rounded-xl transition-all shadow-xl shadow-indigo-500/20 text-xs uppercase tracking-widest">Store Entry</button>
                    </div>
                  </div>
                </motion.div>
              )}

               {activeTab === 'fiveyear' && (
                <motion.div
                  key="fiveyear"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6 pb-24"
                >
                  {/* Page Header */}
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 px-2">
                    <div>
                      <h2 className="text-3xl font-serif text-white flex items-center gap-2">
                        <TrendingUp className="w-8 h-8 text-astro-gold" /> 
                        5-Year Celestial Horizon
                      </h2>
                      <p className="text-slate-400 text-sm mt-1">
                        Detailed year-by-year predictive forecasts in your preferred language.
                      </p>
                    </div>
                    
                    {/* Language Selector */}
                    <div className="flex items-center gap-2 bg-slate-800/80 p-1 rounded-xl border border-white/5">
                      {[
                        { code: 'en', label: 'English' },
                        { code: 'hi', label: 'हिंदी (Hindi)' },
                        { code: 'mr', label: 'मराठी (Marathi)' }
                      ].map((lang) => (
                        <button
                          key={lang.code}
                          onClick={() => setSelectedLanguage(lang.code as Language)}
                          className={cn(
                            "px-3 py-1.5 text-xs font-semibold rounded-lg transition-all",
                            selectedLanguage === lang.code 
                              ? "bg-astro-purple text-white shadow-md" 
                              : "text-slate-400 hover:text-slate-200"
                          )}
                        >
                          {lang.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Baseline state checker */}
                  {!birthData.name ? (
                    <div className="bg-slate-800/40 rounded-[32px] border border-white/5 p-12 text-center space-y-6">
                      <div className="w-16 h-16 rounded-full bg-slate-900 border border-white/10 flex items-center justify-center mx-auto">
                        <User className="w-6 h-6 text-slate-500" />
                      </div>
                      <div className="space-y-2">
                        <h3 className="text-xl font-bold text-white">Identity Missing</h3>
                        <p className="text-slate-400 text-sm max-w-sm mx-auto">
                          Please setup your name and birth chart on the Dashboard first so we can formulate your personalized 5-Year forecast!
                        </p>
                      </div>
                      <button 
                        onClick={() => setActiveTab('entry')}
                        className="bg-astro-purple hover:bg-indigo-500 text-white font-bold px-8 py-3 rounded-xl transition-all shadow-xl shadow-indigo-500/20 text-xs uppercase tracking-widest"
                      >
                        Setup Profile First
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Main controls & Preview */}
                      {!fiveYearPrediction && !fiveYearLoading ? (
                        <div className="bg-slate-800/40 rounded-[32px] border border-white/5 p-12 text-center space-y-6">
                          <div className="w-16 h-16 rounded-full bg-slate-900 border border-white/10 flex items-center justify-center mx-auto">
                            <Sparkles className="w-6 h-6 text-astro-gold" />
                          </div>
                          <div className="space-y-2">
                            <h3 className="text-xl font-bold text-white">Assemble Multi-Year Forecast</h3>
                            <p className="text-slate-400 text-sm max-w-md mx-auto">
                              Generate a high-fidelity yearly trajectory for the next 5 years (2026-2031) mapping your professional heights, financial gateways, health phases, and specific transit remedies.
                            </p>
                          </div>
                          <button
                            onClick={handleGenerateFiveYear}
                            className="bg-astro-purple hover:bg-indigo-500 text-white font-bold px-10 py-4 rounded-xl transition-all shadow-xl shadow-indigo-500/20 text-xs uppercase tracking-wider animate-pulse hover:animate-none"
                          >
                            Generate 5-Year Prophecy ({selectedLanguage === 'en' ? 'English' : selectedLanguage === 'hi' ? 'हिंदी' : 'मराठी'})
                          </button>
                        </div>
                      ) : fiveYearLoading ? (
                        <div className="bg-slate-800/40 rounded-[32px] border border-white/5 p-16 text-center space-y-8">
                          <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
                            <div className="absolute inset-0 border-4 border-astro-purple/20 rounded-full"></div>
                            <div className="absolute inset-0 border-4 border-t-astro-gold rounded-full animate-spin"></div>
                            <Sparkles className="w-8 h-8 text-astro-gold animate-bounce" />
                          </div>
                          <div className="space-y-2">
                            <h3 className="text-xl font-bold text-white tracking-widest uppercase">Aligning Constellations...</h3>
                            <p className="text-slate-400 text-sm max-w-sm mx-auto">
                              Deciphering 5-year solar and lunar transits for {birthData.name} in {selectedLanguage === 'en' ? 'English' : selectedLanguage === 'hi' ? 'Hindi' : 'Marathi'}...
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-8">
                          {/* Premium Multilingual PDF Download Station */}
                          <div className="bg-slate-800/40 rounded-[32px] border border-white/5 p-6 space-y-4">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/5 pb-4">
                              <div>
                                <h3 className="text-md font-bold text-white flex items-center gap-2">
                                  <Download className="w-4 h-4 text-astro-gold" />
                                  PDF Download Center
                                </h3>
                                <p className="text-xs text-slate-400">
                                  Generate and download your 5-Year forecast booklet in any requested language instantly.
                                </p>
                              </div>
                              <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                                <button
                                  onClick={handleCopyFiveYearReport}
                                  className={cn(
                                    "flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-sm",
                                    fiveYearCopied
                                      ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                                      : "bg-indigo-650/30 hover:bg-indigo-600/40 border-indigo-500/30 text-indigo-300 hover:text-white"
                                  )}
                                >
                                  {fiveYearCopied ? (
                                    <>
                                      <Check className="w-3.5 h-3.5" />
                                      Copied Report!
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" />
                                      Copy Report Text
                                    </>
                                  )}
                                </button>
                                <button
                                  onClick={handleGenerateFiveYear}
                                  className="flex-1 sm:flex-initial px-4 py-1.5 rounded-xl bg-slate-900/50 hover:bg-slate-800 border border-white/10 text-xs font-bold text-slate-300 transition-all"
                                >
                                  Regenerate View
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              {/* English PDF Download Option */}
                              <button
                                disabled={downloadingLanguage !== null}
                                onClick={() => handleDownloadInLanguage('en')}
                                className={cn(
                                  "relative group flex flex-col items-center justify-center p-5 rounded-2xl border transition-all text-center",
                                  downloadingLanguage === 'en'
                                    ? "bg-indigo-600/30 border-indigo-500 text-white animate-pulse"
                                    : "bg-slate-900/40 hover:bg-slate-900/80 border-slate-700 text-slate-300 hover:text-white"
                                )}
                              >
                                <div className="text-2xl mb-1 group-hover:scale-110 transition-transform">🇬🇧</div>
                                <span className="text-xs font-black uppercase tracking-wider">English Booklet</span>
                                <span className="text-[10px] text-slate-500 mt-1">
                                  {downloadingLanguage === 'en' ? 'Compiling PDF...' : 'Download PDF Report'}
                                </span>
                                {downloadingLanguage === 'en' && (
                                  <span className="absolute bottom-2 right-2 w-2 h-2 rounded-full bg-indigo-500 animate-ping"></span>
                                )}
                              </button>

                              {/* Hindi PDF Download Option */}
                              <button
                                disabled={downloadingLanguage !== null}
                                onClick={() => handleDownloadInLanguage('hi')}
                                className={cn(
                                  "relative group flex flex-col items-center justify-center p-5 rounded-2xl border transition-all text-center",
                                  downloadingLanguage === 'hi'
                                    ? "bg-amber-600/30 border-amber-500 text-white animate-pulse"
                                    : "bg-slate-900/40 hover:bg-slate-900/80 border-slate-700 text-slate-300 hover:text-white"
                                )}
                              >
                                <div className="text-2xl mb-1 group-hover:scale-110 transition-transform">🇮🇳</div>
                                <span className="text-xs font-black uppercase tracking-wider">हिंदी रिपोर्ट (Hindi)</span>
                                <span className="text-[10px] text-slate-500 mt-1">
                                  {downloadingLanguage === 'hi' ? 'कंपाइल हो रहा है...' : 'PDF डाउनलोड करें'}
                                </span>
                                {downloadingLanguage === 'hi' && (
                                  <span className="absolute bottom-2 right-2 w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
                                )}
                              </button>

                              {/* Marathi PDF Download Option */}
                              <button
                                disabled={downloadingLanguage !== null}
                                onClick={() => handleDownloadInLanguage('mr')}
                                className={cn(
                                  "relative group flex flex-col items-center justify-center p-5 rounded-2xl border transition-all text-center",
                                  downloadingLanguage === 'mr'
                                    ? "bg-emerald-600/30 border-emerald-500 text-white animate-pulse"
                                    : "bg-slate-900/40 hover:bg-slate-900/80 border-slate-700 text-slate-300 hover:text-white"
                                )}
                              >
                                <div className="text-2xl mb-1 group-hover:scale-110 transition-transform">🇮🇳</div>
                                <span className="text-xs font-black uppercase tracking-wider">मराठी रिपोर्ट (Marathi)</span>
                                <span className="text-[10px] text-slate-500 mt-1">
                                  {downloadingLanguage === 'mr' ? 'कंपाइल होत आहे...' : 'PDF डाउनलोड करा'}
                                </span>
                                {downloadingLanguage === 'mr' && (
                                  <span className="absolute bottom-2 right-2 w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Celestial Audio Prophecy Center */}
                          <div id="celestial-audio-center" className="bg-gradient-to-br from-[#1e1b4b]/30 to-slate-900/50 rounded-[32px] border border-indigo-500/10 p-6 space-y-6">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[#ffffff0a] pb-4">
                              <div>
                                <h3 className="text-md font-bold text-white flex items-center gap-2">
                                  <Volume2 className="w-5 h-5 text-astro-gold" />
                                  Spoken Astro-Prophecy Center (Voice Broadcast)
                                </h3>
                                <p className="text-xs text-slate-400">
                                  Listen to or download a personalized audio forecast narration synthetically recorded by celestial guide voices.
                                </p>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              {(['en', 'hi', 'mr'] as Language[]).map((lang) => {
                                const langLabels = { 
                                  en: { name: 'English Forecast', flag: '🇬🇧' }, 
                                  hi: { name: 'हिंदी भविष्यवाणी (Hindi)', flag: '🇮🇳' }, 
                                  mr: { name: 'मराठी भविष्यवाणी (Marathi)', flag: '🇮🇳' } 
                                };
                                const isLoading = audioLoading[lang];
                                const isCurrent = activeAudioLanguage === lang;
                                const isCached = !!audioData[lang];

                                return (
                                  <div
                                    key={lang}
                                    id={`audio-card-${lang}`}
                                    className={cn(
                                      "bg-slate-900/40 rounded-2xl border p-4 flex flex-col justify-between space-y-4 transition-all hover:border-indigo-500/30",
                                      isCurrent
                                        ? "border-indigo-500 bg-indigo-950/20 shadow-lg shadow-indigo-500/5"
                                        : "border-slate-800"
                                    )}
                                  >
                                    <div className="flex items-center gap-2.5">
                                      <div className="text-2xl">{langLabels[lang].flag}</div>
                                      <div>
                                        <h4 className="text-xs font-black text-white uppercase tracking-wider">{langLabels[lang].name}</h4>
                                        <p className="text-[10px] text-slate-500">
                                          {isCurrent && isPlaying ? "Active Broadcast" : isCached ? "Ready to Play" : "Astro Synthesis Ready"}
                                        </p>
                                      </div>
                                    </div>

                                    {/* Script Preview if loaded */}
                                    {isCached && (
                                      <div id={`audio-script-preview-${lang}`} className="text-[10px] italic text-slate-400 bg-slate-950/50 p-2.5 rounded-lg border border-white/5 max-h-16 overflow-y-auto no-scrollbar">
                                        "{audioData[lang]?.scriptText}"
                                      </div>
                                    )}

                                    <div className="flex gap-2 w-full">
                                      {/* Play/Generate Button */}
                                      <button
                                        id={`btn-play-audio-${lang}`}
                                        disabled={Object.values(audioLoading).some(x => x)}
                                        onClick={() => handlePlayAudioInLanguage(lang)}
                                        className={cn(
                                          "flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
                                          isCurrent && isPlaying
                                            ? "bg-rose-500/20 border border-rose-500/50 text-rose-300 hover:bg-rose-500/35"
                                            : isCached
                                            ? "bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30"
                                            : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-500/10"
                                        )}
                                      >
                                        {isLoading ? (
                                          <>
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                            Synthesizing...
                                          </>
                                        ) : isCurrent && isPlaying ? (
                                          <>
                                            <Pause className="w-3.5 h-3.5" />
                                            Pause Voice
                                          </>
                                        ) : (
                                          <>
                                            <Play className="w-3.5 h-3.5" />
                                            {isCached ? "Play Audio" : "Generate Audio"}
                                          </>
                                        )}
                                      </button>

                                      {/* Download button if media cached */}
                                      {isCached && (
                                        <button
                                          id={`btn-download-audio-${lang}`}
                                          onClick={() => handleDownloadAudio(lang)}
                                          title="Download audio file"
                                          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-300 hover:text-white transition-all cursor-pointer"
                                        >
                                          <Download className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Animated Visualizer when actively playing */}
                            {isPlaying && activeAudioLanguage && (
                              <div id="audio-live-visualizer" className="flex items-center justify-between bg-indigo-500/5 border border-indigo-500/20 rounded-2xl px-4 py-3 animate-fade-in">
                                <div className="flex items-center gap-3">
                                  <div className="flex items-end gap-0.5 h-4 w-6">
                                    <span className="w-1 bg-[#818cf8] rounded-full animate-pulse h-2" style={{ animationDelay: '0.1s', animationDuration: '0.6s' }}></span>
                                    <span className="w-1 bg-[#818cf8] rounded-full animate-pulse h-4" style={{ animationDelay: '0.3s', animationDuration: '0.4s' }}></span>
                                    <span className="w-1 bg-[#a78bfa] rounded-full animate-pulse h-3" style={{ animationDelay: '0.2s', animationDuration: '0.7s' }}></span>
                                    <span className="w-1 bg-[#c084fc] rounded-full animate-pulse h-5" style={{ animationDelay: '0.5s', animationDuration: '0.5s' }}></span>
                                    <span className="w-1 bg-[#e9d5ff] rounded-full animate-pulse h-1" style={{ animationDelay: '0.4s', animationDuration: '0.8s' }}></span>
                                  </div>
                                  <span className="text-xs text-indigo-300 font-mono tracking-wider">
                                    Streaming audio prophecy: {activeAudioLanguage === 'en' ? 'English' : activeAudioLanguage === 'hi' ? 'Hindi' : 'Marathi'} Voice
                                  </span>
                                </div>
                                <button
                                  id="btn-stop-audio-vis"
                                  onClick={() => {
                                    if (audioRef.current) {
                                      audioRef.current.pause();
                                      setIsPlaying(false);
                                    }
                                  }}
                                  className="text-xs font-bold text-slate-400 hover:text-white transition-all underline cursor-pointer"
                                >
                                  Mute / Stop
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Beautiful Interactive Layout */}
                          <div id="fiveyear-web-report" className="bg-slate-800/20 border border-white/5 rounded-[32px] p-8 space-y-8 relative overflow-hidden">
                             {/* Top action header for web report */}
                             <div className="flex justify-between items-center border-b border-white/5 pb-3">
                               <span className="text-[10px] font-bold text-[#818cf8] font-mono tracking-widest uppercase">Planetary Vision Map</span>
                               <button
                                 onClick={handleCopyFiveYearReport}
                                 className={cn(
                                   "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border shadow-sm cursor-pointer",
                                   fiveYearCopied
                                     ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                                     : "bg-slate-900/60 hover:bg-slate-800 border-white/10 text-slate-300 hover:text-white"
                                 )}
                               >
                                 {fiveYearCopied ? (
                                   <>
                                     <Check className="w-3.5 h-3.5" />
                                     Copied Full Report!
                                   </>
                                 ) : (
                                   <>
                                     <Copy className="w-3.5 h-3.5" />
                                     Copy Full Report
                                   </>
                                 )}
                               </button>
                             </div>

                             {/* Summary Bento Card */}
                             <div className="bg-gradient-to-br from-indigo-900/30 to-slate-800/30 rounded-2xl border border-indigo-500/20 p-6 space-y-3">
                                <div className="flex items-center gap-2">
                                   <Sparkles className="w-5 h-5 text-astro-gold" />
                                   <h4 className="text-xs font-black uppercase tracking-[0.2em] text-[#818cf8]">5-Year Celestial Summary</h4>
                                </div>
                                <div className="markdown-body text-sm leading-relaxed text-slate-200">
                                   <ReactMarkdown>{fiveYearPrediction.summary}</ReactMarkdown>
                                </div>
                             </div>

                             {/* Year by Year Prophecies */}
                             <div className="space-y-6">
                                <h4 className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 border-b border-white/5 pb-2">Yearly Predictions (2026 - 2031)</h4>
                                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                                   {[
                                     { year: 'Year 1', desc: 'Starting Phase', content: fiveYearPrediction.year1, color: 'text-indigo-400', border: 'border-indigo-500/15', bg: 'bg-indigo-500/5' },
                                     { year: 'Year 2', desc: 'Shift & Growth', content: fiveYearPrediction.year2, color: 'text-emerald-400', border: 'border-emerald-500/15', bg: 'bg-emerald-500/5' },
                                     { year: 'Year 3', desc: 'Peak Alignment', content: fiveYearPrediction.year3, color: 'text-amber-400', border: 'border-amber-500/15', bg: 'bg-amber-500/5' },
                                     { year: 'Year 4', desc: 'Consolidation', content: fiveYearPrediction.year4, color: 'text-teal-400', border: 'border-teal-500/15', bg: 'bg-teal-500/5' },
                                     { year: 'Year 5', desc: 'Destiny Peak', content: fiveYearPrediction.year5, color: 'text-rose-400', border: 'border-rose-500/15', bg: 'bg-rose-500/5' },
                                   ].map((item, index) => (
                                     <div key={item.year} className={cn("p-5 rounded-2xl border flex flex-col gap-3 relative overflow-hidden", item.bg, item.border)}>
                                        <div className="flex justify-between items-center">
                                           <span className={cn("text-xs font-black uppercase tracking-widest", item.color)}>{item.year}</span>
                                           <span className="text-[10px] text-slate-500 font-bold font-mono">#{index + 1}</span>
                                        </div>
                                        <div className="markdown-body text-xs leading-relaxed text-slate-300">
                                           <ReactMarkdown>{item.content}</ReactMarkdown>
                                        </div>
                                     </div>
                                   ))}
                                </div>
                             </div>

                             {/* Overcoming Obstacles & Remedies */}
                             <div className="bg-slate-800/30 rounded-2xl border border-white/5 p-6 space-y-3">
                                <div className="flex items-center gap-2">
                                   <Target className="w-5 h-5 text-red-400" />
                                   <h4 className="text-xs font-black uppercase tracking-[0.2em] text-red-400 font-serif">Remedies & Guidelines</h4>
                                </div>
                                <div className="markdown-body text-xs leading-relaxed text-slate-300">
                                   <ReactMarkdown>{fiveYearPrediction.remedies}</ReactMarkdown>
                                </div>
                             </div>
                          </div>

                          {/* Offscreen / Printable Template specifically optimized for standard crisp white page PDF rendering */}
                          <div style={{ position: 'fixed', top: '0', left: '0', width: '800px', zIndex: -9999, pointerEvents: 'none' } as React.CSSProperties}>
                             <div id="fiveyear-pdf-print-root" className="bg-white text-slate-900 p-12 space-y-8 font-sans w-[800px]" style={{ color: '#0f172a', backgroundColor: '#ffffff' }}>
                                <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4">
                                   <div>
                                      <span className="text-[10px] font-bold tracking-[0.3em] text-[#4f46e5] uppercase">Astrological Horizon Map (5-Year Planetary Guide)</span>
                                      <h2 className="text-3xl font-serif font-bold text-slate-900 mt-1">{birthData.name}</h2>
                                      <p className="text-xs text-slate-500">
                                         Birth Date: {birthData.dob} | Time: {birthData.time} | Place: {birthData.place}
                                      </p>
                                   </div>
                                   <div className="text-right">
                                      <span className="font-bold text-xl tracking-tight text-slate-900 font-serif">Astra Vue</span>
                                      <div className="text-[9px] text-slate-400 uppercase tracking-widest font-mono">Multilingual Forecast</div>
                                   </div>
                                </div>

                                <div className="space-y-4" style={{ backgroundColor: '#f1f5f9', padding: '20px', borderRadius: '12px', border: '1px solid #cbd5e1' }}>
                                   <h3 className="text-xs font-bold uppercase tracking-wider text-[#4f46e5]">Global 5-Year Astral Summary</h3>
                                   <div className="text-sm leading-relaxed text-slate-800">
                                      <ReactMarkdown>{fiveYearPrediction.summary}</ReactMarkdown>
                                   </div>
                                </div>

                                <div className="space-y-6">
                                   <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1">Annual Forecast Breakdown</h3>
                                   {[
                                      { title: 'Year 1 Forecast', text: fiveYearPrediction.year1 },
                                      { title: 'Year 2 Forecast', text: fiveYearPrediction.year2 },
                                      { title: 'Year 3 Forecast', text: fiveYearPrediction.year3 },
                                      { title: 'Year 4 Forecast', text: fiveYearPrediction.year4 },
                                      { title: 'Year 5 Forecast', text: fiveYearPrediction.year5 },
                                   ].map((item, idx) => (
                                      <div key={idx} className="pb-4 border-b border-slate-100 last:border-0">
                                         <h4 className="text-sm font-bold text-slate-900 mb-1">{item.title}</h4>
                                         <div className="text-xs leading-relaxed text-[#1e293b]">
                                            <ReactMarkdown>{item.text}</ReactMarkdown>
                                         </div>
                                      </div>
                                   ))}
                                </div>

                                <div className="p-5 rounded-xl border border-yellow-200 bg-yellow-50/50 space-y-2">
                                   <h3 className="text-xs font-bold uppercase tracking-wider text-yellow-850">Prescribed Remedies & Spiritual Guidelines</h3>
                                   <div className="text-xs leading-relaxed text-[#0f172a]">
                                      <ReactMarkdown>{fiveYearPrediction.remedies}</ReactMarkdown>
                                   </div>
                                </div>

                                <div className="text-center pt-8 border-t border-slate-200">
                                   <p className="text-[9px] text-slate-400">© 2026 Astra Vue. Built dynamically using Advanced Vedic Astronomical computations.</p>
                                </div>
                             </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </motion.div>
              )}

              {activeTab === 'community' && (
                <motion.div
                  key="community"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-6 pb-24"
                >
                  <div className="bg-gradient-to-br from-astro-purple/20 to-slate-800/40 rounded-[32px] border border-white/5 p-12 text-center space-y-6">
                    <div className="w-16 h-16 rounded-full bg-slate-900 border border-white/10 flex items-center justify-center mx-auto">
                        <Users className="w-6 h-6 text-astro-gold" />
                    </div>
                    <div className="space-y-2">
                       <h2 className="text-3xl font-serif text-white">Circle of Souls</h2>
                       <p className="text-slate-400 text-sm max-w-sm mx-auto">Sync experiences and find collective guidance with others on the same celestial path.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {[
                      { title: "Mercury Retrograde Survival Tips", author: "AriesMoon", replies: 24, cat: "Remedies", color: "text-red-400" },
                      { title: "New Moon Intentions for Finances", author: "ZenMaster", replies: 12, cat: "Goals", color: "text-emerald-400" },
                      { title: "Deep Meditation Music Recommendations", author: "StarChild", replies: 56, cat: "Growth", color: "text-astro-gold" },
                    ].map((post, i) => (
                      <div key={i} className="bg-slate-800/40 rounded-[28px] border border-white/5 p-6 flex items-center justify-between hover:bg-slate-800/60 transition-all cursor-pointer group">
                        <div className="space-y-2">
                           <div className={cn("text-[9px] font-black uppercase tracking-[0.3em]", post.color)}>{post.cat}</div>
                           <h4 className="text-lg font-serif text-slate-200 group-hover:text-white transition-colors">{post.title}</h4>
                           <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">by {post.author} • {post.replies} responses</p>
                        </div>
                        <ChevronRight className="w-5 h-5 text-slate-600 group-hover:text-astro-gold group-hover:translate-x-1 transition-all" />
                      </div>
                    ))}
                  </div>

                  <button className="w-full border-2 border-dashed border-white/5 hover:border-astro-purple/30 rounded-[32px] py-16 flex flex-col items-center justify-center gap-3 group transition-all">
                     <div className="p-3 bg-white/5 rounded-full text-slate-600 group-hover:text-astro-purple transition-all">
                        <Plus className="w-6 h-6" />
                     </div>
                     <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 group-hover:text-slate-300">Initiate Discussion</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Download Assistant Modal */}
        <AnimatePresence>
          {downloadModalOpen && (
            <motion.div 
              key="download-assistant-modal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-955/80 backdrop-blur-xl overflow-hidden"
              style={{ backgroundColor: 'rgba(2, 6, 23, 0.85)' }}
            >
              <motion.div
                initial={{ scale: 0.95, y: 15 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 15 }}
                className="w-full max-w-2xl bg-slate-900 border border-white/10 rounded-[32px] overflow-hidden shadow-2xl flex flex-col max-h-[85vh] text-slate-100"
              >
                {/* Header */}
                <div className="flex justify-between items-center px-8 py-5 border-b border-white/5 bg-slate-950/40">
                  <div>
                    <h3 className="text-lg font-serif font-bold text-white flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-indigo-400" />
                      Astra Download Assistant
                    </h3>
                    <p className="text-[11px] text-slate-450 font-mono mt-0.5">{downloadingReportName}.pdf</p>
                  </div>
                  <button 
                    onClick={() => setDownloadModalOpen(false)}
                    className="p-1.5 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-all cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Content Area */}
                <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar text-left">
                  {!downloadPreviewUrl ? (
                    <div className="py-16 text-center space-y-6 flex flex-col items-center justify-center">
                      <div className="relative w-20 h-20 flex items-center justify-center">
                        <div className="absolute inset-0 border-4 border-slate-800 rounded-full"></div>
                        <div className="absolute inset-0 border-4 border-t-indigo-400 rounded-full animate-spin"></div>
                        <Download className="w-6 h-6 text-indigo-400 animate-bounce" />
                      </div>
                      <div className="space-y-2">
                        <h4 className="text-md font-bold text-white">Compiling High-Resolution Layout</h4>
                        <p className="text-xs text-slate-400 max-w-sm mx-auto">
                          Inlining beautiful high-contrast text, compiling native multilingual characters, and formatting crisp astronomical pages...
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6 text-left">
                      {/* Success & Sandbox Guidance Callout */}
                      <div className="bg-indigo-500/10 border border-indigo-500/20 p-5 rounded-2xl space-y-3">
                        <h4 className="text-sm font-bold text-white flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-indigo-400" />
                          Document Ready for Save!
                        </h4>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          Your PDF has been compiled. If your browser blocks the automatic popup download inside this AI Studio iframe:
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div className="p-3 bg-slate-950/40 rounded-xl space-y-1">
                            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">Option 1 (Fastest)</span>
                            <p className="text-[11px] text-slate-400">
                              <strong>Right-click the preview below</strong> and select <span className="text-white">"Save Image As..."</span> to save this high-res report card instantly!
                            </p>
                          </div>
                          <div className="p-3 bg-slate-950/40 rounded-xl space-y-1">
                            <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider block">Option 2 (Direct PDF)</span>
                            <p className="text-[11px] text-slate-400">
                              Click the <span className="text-white">"Open App in New Tab"</span> arrow at the top right of your browser, then click download for a direct standard PDF.
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Download Buttons Bar */}
                      <div className="flex flex-col sm:flex-row gap-3">
                        <button
                          onClick={() => generatePDF(downloadingElementId, downloadingReportName)}
                          className="flex-1 bg-astro-purple hover:bg-indigo-505 text-white font-bold py-3.5 px-6 rounded-xl transition-all shadow-xl shadow-indigo-500/20 text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Download className="w-4 h-4" /> Trigger Auto PDF Again
                        </button>
                        <button
                          onClick={() => {
                            const printWin = window.open();
                            if (printWin) {
                              printWin.document.write(`<img src="${downloadPreviewUrl}" style="width:100%"/>`);
                              printWin.document.close();
                              printWin.focus();
                              setTimeout(() => {
                                printWin.print();
                              }, 1000);
                            } else {
                              alert("Popups are blocked! Please copy/right click the report below.");
                            }
                          }}
                          className="px-5 py-3.5 rounded-xl border border-white/10 hover:bg-white/5 text-xs font-semibold text-slate-300 transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                          Send to Print/PDF
                        </button>
                      </div>

                      {/* Preview Image Card Container */}
                      <div className="space-y-2">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">Document Preview (Drag or Right-Click to Copy/Save)</span>
                        <div className="border border-white/10 rounded-2xl overflow-hidden bg-white max-h-[300px] overflow-y-auto p-2 scrollbar-thin shadow-inner">
                          <img 
                            referrerPolicy="no-referrer"
                            src={downloadPreviewUrl} 
                            alt="Astra Report Preview Card" 
                            className="w-full h-auto block select-all cursor-grab active:cursor-grabbing"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer Bar */}
                <div className="flex justify-end gap-3 px-8 py-4 border-t border-white/5 bg-slate-950/20">
                  <button
                    onClick={() => setDownloadModalOpen(false)}
                    className="px-6 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition-all cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <Navigation activeTab={activeTab} setActiveTab={setActiveTab} />
      </main>
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <MainContent />
    </ThemeProvider>
  );
}
