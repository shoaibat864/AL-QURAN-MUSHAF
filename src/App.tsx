/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  MoreVertical, 
  Settings, 
  Info, 
  Search, 
  X, 
  ChevronRight, 
  ChevronLeft, 
  BookOpen, 
  MessageSquare, 
  User as UserIcon,
  LogOut,
  Globe,
  MapPin,
  Send
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";
import ReactMarkdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

import { User, Surah, Ayah, ReadingMode } from './types';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Components ---

const Modal = ({ isOpen, onClose, title, children }: { isOpen: boolean, onClose: () => void, title: string, children: React.ReactNode }) => (
  <AnimatePresence>
    {isOpen && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="bg-gold-50 w-full max-w-md rounded-2xl overflow-hidden shadow-2xl border-2 border-gold-400"
        >
          <div className="bg-gold-600 p-4 flex justify-between items-center text-white">
            <h2 className="text-xl font-display font-bold">{title}</h2>
            <button onClick={onClose} className="p-1 hover:bg-gold-500 rounded-full transition-colors">
              <X size={24} />
            </button>
          </div>
          <div className="p-6 max-h-[80vh] overflow-y-auto">
            {children}
          </div>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

export default function App() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAIChatOpen, setIsAIChatOpen] = useState(false);
  
  const [user, setUser] = useState<User | null>(null);
  const [readingMode, setReadingMode] = useState<ReadingMode>("arabic");
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [selectedSurah, setSelectedSurah] = useState<number | null>(1);
  const [surahData, setSurahData] = useState<{ ayahs: Ayah[], surah: Surah } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  
  const [aiMessages, setAiMessages] = useState<{ role: 'user' | 'model', content: string }[]>([]);
  const [aiInput, setAiInput] = useState("");
  const [isAiLoading, setIsAiLoading] = useState(false);

  const ai = useMemo(() => new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }), []);

  useEffect(() => {
    fetchSurahs();
  }, []);

  useEffect(() => {
    if (selectedSurah) {
      fetchSurahDetails(selectedSurah);
    }
  }, [selectedSurah, readingMode]);

  const fetchSurahs = async () => {
    try {
      const res = await fetch('https://api.alquran.cloud/v1/surah');
      const data = await res.json();
      setSurahs(data.data);
    } catch (err) {
      console.error("Failed to fetch surahs", err);
    }
  };

  const fetchSurahDetails = async (num: number) => {
    setLoading(true);
    try {
      let edition = "quran-uthmani";
      if (readingMode === "urdu") edition = "quran-uthmani,ur.kanzuliman";
      
      const res = await fetch(`https://api.alquran.cloud/v1/surah/${num}/editions/${edition}`);
      const data = await res.json();
      
      if (readingMode === "urdu") {
        const arabicAyahs = data.data[0].ayahs;
        const urduAyahs = data.data[1].ayahs;
        const combined = arabicAyahs.map((a: any, i: number) => ({
          ...a,
          translation: urduAyahs[i].text
        }));
        setSurahData({ ayahs: combined, surah: data.data[0] });
      } else {
        setSurahData({ ayahs: data.data[0].ayahs, surah: data.data[0] });
      }
    } catch (err) {
      console.error("Failed to fetch surah details", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredSurahs = surahs.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.englishName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.number.toString() === searchQuery
  );

  const handleAISend = async () => {
    if (!aiInput.trim()) return;
    const userMsg = aiInput;
    setAiMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setAiInput("");
    setIsAiLoading(true);

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: userMsg,
        config: {
          systemInstruction: "You are an Islamic AI assistant for the 'Al Quran Mosaf' app. You help users understand the Quran based on Kanzul Iman and traditional interpretations. Answer in the language the user asks. If they ask for a surah or ayah, provide context and meaning."
        }
      });
      setAiMessages(prev => [...prev, { role: 'model', content: response.text || "I couldn't generate a response." }]);
    } catch (err) {
      setAiMessages(prev => [...prev, { role: 'model', content: "Error connecting to AI service." }]);
    } finally {
      setIsAiLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* --- Header --- */}
      <header className="bg-gold-600 text-white p-4 shadow-lg sticky top-0 z-40 flex items-center justify-between">
        <button 
          onClick={() => setIsMenuOpen(true)}
          className="p-2 hover:bg-gold-500 rounded-full transition-colors"
        >
          <MoreVertical size={24} />
        </button>
        
        <h1 className="text-2xl font-display font-bold tracking-wider shimmer-gold !-webkit-text-fill-color-inherit">
          Al Quran Mosaf
        </h1>
        
        <div className="flex gap-2">
          <button 
            onClick={() => setIsAboutOpen(true)}
            className="p-2 hover:bg-gold-500 rounded-full transition-colors"
          >
            <Info size={24} />
          </button>
          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 hover:bg-gold-500 rounded-full transition-colors"
          >
            <Settings size={24} />
          </button>
        </div>
      </header>

      {/* --- Main Content --- */}
      <main className="flex-1 p-4 md:p-8 max-w-4xl mx-auto w-full">
        {/* Mode Selector */}
        <div className="flex justify-center mb-8 gap-2">
          {(['arabic', 'urdu', 'ai'] as ReadingMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => setReadingMode(mode)}
              className={cn(
                "px-4 py-2 rounded-full font-medium transition-all border-2",
                readingMode === mode 
                  ? "bg-gold-600 text-white border-gold-600 shadow-md" 
                  : "bg-white text-gold-700 border-gold-200 hover:border-gold-400"
              )}
            >
              {mode.charAt(0).toUpperCase() + mode.slice(1)}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 space-y-4">
            <div className="w-12 h-12 border-4 border-gold-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-gold-700 font-medium">Loading Mushaf...</p>
          </div>
        ) : surahData ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mushaf-border bg-white p-6 md:p-12 min-h-[600px]"
          >
            {/* Surah Header */}
            <div className="text-center mb-12 border-b-2 border-gold-100 pb-8">
              <h2 className="arabic-text text-4xl mb-4 text-gold-800">{surahData.surah.name}</h2>
              <p className="font-display text-2xl text-gold-600">{surahData.surah.englishName}</p>
              <p className="text-gold-400 text-sm uppercase tracking-widest mt-2">
                {surahData.surah.revelationType} • {surahData.surah.numberOfAyahs} Ayahs
              </p>
              {surahData.surah.number !== 1 && surahData.surah.number !== 9 && (
                <div className="mt-8">
                  <p className="arabic-text text-3xl text-gold-900">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p>
                </div>
              )}
            </div>

            {/* Ayahs */}
            <div className="space-y-12 relative">
              {/* Decorative corner elements */}
              <div className="absolute -top-4 -left-4 w-12 h-12 border-t-2 border-l-2 border-gold-400 rounded-tl-lg opacity-40" />
              <div className="absolute -top-4 -right-4 w-12 h-12 border-t-2 border-r-2 border-gold-400 rounded-tr-lg opacity-40" />
              <div className="absolute -bottom-4 -left-4 w-12 h-12 border-b-2 border-l-2 border-gold-400 rounded-bl-lg opacity-40" />
              <div className="absolute -bottom-4 -right-4 w-12 h-12 border-b-2 border-r-2 border-gold-400 rounded-br-lg opacity-40" />

              {surahData.ayahs.map((ayah, idx) => (
                <div 
                  key={ayah.number} 
                  className="group cursor-pointer relative"
                  onClick={() => {
                    if (readingMode === "ai") {
                      const lang = prompt("Select Language (English, Bengali, Urdu, etc.):", "Bengali");
                      if (lang) {
                        setAiInput(`Translate Ayah ${ayah.numberInSurah} of Surah ${surahData.surah.englishName} into ${lang} based on Kanzul Iman.`);
                        setIsAIChatOpen(true);
                      }
                    }
                  }}
                >
                  <div className="flex justify-between items-start gap-4 mb-4">
                    <div className="relative shrink-0">
                      <div className="absolute inset-0 bg-gold-200 rounded-full scale-125 opacity-20 group-hover:opacity-40 transition-opacity" />
                      <span className="relative bg-gold-100 text-gold-700 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold">
                        {ayah.numberInSurah}
                      </span>
                    </div>
                    <p className="arabic-text text-3xl md:text-4xl leading-[2.5] text-right flex-1 text-gold-950 group-hover:text-gold-700 transition-colors">
                      {ayah.text}
                    </p>
                  </div>
                  
                  {(readingMode === "urdu" || readingMode === "ai") && (ayah as any).translation && (
                    <p className="text-gold-700 font-medium border-l-4 border-gold-300 pl-4 py-2 italic">
                      {(ayah as any).translation}
                    </p>
                  )}
                  
                  {readingMode === "ai" && (
                    <button 
                      onClick={() => {
                        setAiInput(`Explain Ayah ${ayah.numberInSurah} of Surah ${surahData.surah.englishName}`);
                        setIsAIChatOpen(true);
                      }}
                      className="mt-2 text-xs text-gold-500 hover:text-gold-700 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <MessageSquare size={14} /> Ask AI about this Ayah
                    </button>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        ) : (
          <div className="text-center py-20">
            <BookOpen size={64} className="mx-auto text-gold-200 mb-4" />
            <p className="text-gold-500">Select a Surah from the menu to begin reading.</p>
          </div>
        )}
      </main>

      {/* --- Sidebar Menu --- */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMenuOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
            />
            <motion.div 
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              className="fixed left-0 top-0 bottom-0 w-80 bg-gold-50 z-50 shadow-2xl border-r-2 border-gold-200 flex flex-col"
            >
              <div className="p-6 bg-gold-600 text-white flex justify-between items-center">
                <h2 className="text-xl font-display font-bold">Surah List</h2>
                <button onClick={() => setIsMenuOpen(false)} className="p-1 hover:bg-gold-500 rounded-full">
                  <X size={24} />
                </button>
              </div>
              
              <div className="p-4 border-b border-gold-200">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gold-400" size={18} />
                  <input 
                    type="text" 
                    placeholder="Search by name or number..."
                    className="w-full pl-10 pr-4 py-2 bg-white border border-gold-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gold-400 text-gold-800"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
              
              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {filteredSurahs.map((s) => (
                  <button
                    key={s.number}
                    onClick={() => {
                      setSelectedSurah(s.number);
                      setIsMenuOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center justify-between p-3 rounded-xl transition-all",
                      selectedSurah === s.number 
                        ? "bg-gold-100 text-gold-800 border-l-4 border-gold-600" 
                        : "hover:bg-gold-100/50 text-gold-700"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-gold-400 w-6">{s.number}</span>
                      <div className="text-left">
                        <p className="font-bold text-sm">{s.englishName}</p>
                        <p className="text-[10px] text-gold-400 uppercase tracking-wider">{s.englishNameTranslation}</p>
                      </div>
                    </div>
                    <span className="arabic-text text-lg">{s.name}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* --- About Modal --- */}
      <Modal isOpen={isAboutOpen} onClose={() => setIsAboutOpen(false)} title="About Developer">
        <div className="space-y-6">
          <div className="border-b border-gold-200 pb-4">
            <h3 className="text-gold-600 font-bold mb-2">English</h3>
            <div className="space-y-2 text-sm">
              <p><span className="font-semibold">Developer Name:</span> MOHAMMAD SHOAIB AHMAD TAMIM</p>
              <p><span className="font-semibold">Nationality:</span> BANGLADESH</p>
              <p><span className="font-semibold">Technologies:</span> COMPUTER & PYTHON LANGUAGE</p>
              <p><span className="font-semibold">App Version:</span> 3.2.2026</p>
            </div>
          </div>
          <div>
            <h3 className="text-gold-600 font-bold mb-2">বাংলা</h3>
            <div className="space-y-2 text-sm leading-relaxed">
              <p><span className="font-semibold">ডেভেলপার পরিচিতি:</span> মোহাম্মদ শোয়েব আহমদ তামিম</p>
              <p><span className="font-semibold">অ্যাপের উদ্দেশ্য:</span> এটি একটি প্রিমিয়াম কুরআন অ্যাপ যা উসমানি স্ক্রিপ্ট এবং এআই ফিচারের মাধ্যমে কুরআন পাঠকে সহজতর করে।</p>
              <p><span className="font-semibold">ব্যবহৃত প্রযুক্তি:</span> কম্পিউটার সায়েন্স এবং পাইথন ল্যাঙ্গুয়েজ ভিত্তিক আধুনিক টেকনোলজি।</p>
            </div>
          </div>
        </div>
      </Modal>

      {/* --- Settings Modal --- */}
      <Modal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} title="Settings & Profile">
        {!user ? (
          <div className="space-y-6">
            <div className="bg-gold-100 p-4 rounded-xl">
              <h3 className="font-bold text-gold-800 mb-4 flex items-center gap-2">
                <UserIcon size={18} /> Registration
              </h3>
              <form className="space-y-3" onSubmit={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const data = Object.fromEntries(formData);
                try {
                  const res = await fetch('/api/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                  });
                  const result = await res.json();
                  if (result.success) {
                    setUser({
                      id: result.userId,
                      firstName: data.firstName as string,
                      lastName: data.lastName as string,
                      email: data.email as string,
                      country: data.country as string,
                      district: data.district as string,
                      registrationDate: new Date().toLocaleDateString()
                    });
                  } else {
                    alert(result.error);
                  }
                } catch (err) {
                  alert("Registration failed");
                }
              }}>
                <div className="grid grid-cols-2 gap-2">
                  <input name="firstName" placeholder="First Name" className="p-2 rounded-lg border border-gold-200 text-sm" required />
                  <input name="lastName" placeholder="Last Name" className="p-2 rounded-lg border border-gold-200 text-sm" required />
                </div>
                <input name="email" type="email" placeholder="Email" className="w-full p-2 rounded-lg border border-gold-200 text-sm" required />
                <input name="password" type="password" placeholder="Password" className="w-full p-2 rounded-lg border border-gold-200 text-sm" required />
                <div className="grid grid-cols-2 gap-2">
                  <select name="country" className="p-2 rounded-lg border border-gold-200 text-sm" required>
                    <option value="">Country</option>
                    <option value="Bangladesh">Bangladesh</option>
                    <option value="Saudi Arabia">Saudi Arabia</option>
                  </select>
                  <select name="district" className="p-2 rounded-lg border border-gold-200 text-sm" required>
                    <option value="">District</option>
                    <option value="Dhaka">Dhaka</option>
                    <option value="Chittagong">Chittagong</option>
                  </select>
                </div>
                <button type="submit" className="w-full bg-gold-600 text-white py-2 rounded-lg font-bold hover:bg-gold-700 transition-colors">
                  Register
                </button>
              </form>
            </div>
            
            <div className="text-center">
              <p className="text-xs text-gold-400 mb-2">Already have an account?</p>
              <button 
                onClick={async () => {
                  const email = prompt("Enter Email:");
                  const password = prompt("Enter Password:");
                  if (email && password) {
                    try {
                      const res = await fetch('/api/login', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email, password })
                      });
                      const result = await res.json();
                      if (result.success) {
                        setUser(result.user);
                      } else {
                        alert(result.error);
                      }
                    } catch (err) {
                      alert("Login failed");
                    }
                  }
                }}
                className="text-gold-600 font-bold text-sm hover:underline"
              >
                Login
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center gap-4 p-4 bg-gold-100 rounded-2xl">
              <div className="w-16 h-16 bg-gold-600 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                {user.firstName[0]}{user.lastName[0]}
              </div>
              <div>
                <h3 className="text-xl font-bold text-gold-800">{user.firstName} {user.lastName}</h3>
                <p className="text-xs text-gold-500">{user.email}</p>
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-gold-700">
                <BookOpen size={18} className="text-gold-400" />
                <div className="text-sm">
                  <p className="text-[10px] uppercase text-gold-400 font-bold">Registration Date</p>
                  <p>{user.registrationDate}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-gold-700">
                <Globe size={18} className="text-gold-400" />
                <div className="text-sm">
                  <p className="text-[10px] uppercase text-gold-400 font-bold">Current Country</p>
                  <p>{user.country}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-gold-700">
                <MapPin size={18} className="text-gold-400" />
                <div className="text-sm">
                  <p className="text-[10px] uppercase text-gold-400 font-bold">Current Location</p>
                  <p>{user.district}</p>
                </div>
              </div>
            </div>
            
            <button 
              onClick={() => setUser(null)}
              className="w-full flex items-center justify-center gap-2 text-red-500 font-bold py-2 border-2 border-red-100 rounded-xl hover:bg-red-50 transition-colors"
            >
              <LogOut size={18} /> Logout
            </button>
          </div>
        )}
      </Modal>

      {/* --- AI Chat Floating Button & Panel --- */}
      <button 
        onClick={() => setIsAIChatOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gold-600 text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 transition-transform z-40"
      >
        <MessageSquare size={28} />
      </button>

      <AnimatePresence>
        {isAIChatOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 100, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 100, scale: 0.9 }}
            className="fixed bottom-24 right-6 w-full max-w-[350px] h-[500px] bg-white rounded-2xl shadow-2xl border-2 border-gold-400 z-50 flex flex-col overflow-hidden"
          >
            <div className="bg-gold-600 p-4 text-white flex justify-between items-center">
              <div className="flex items-center gap-2">
                <MessageSquare size={20} />
                <h3 className="font-bold">Quran AI Assistant</h3>
              </div>
              <button onClick={() => setIsAIChatOpen(false)} className="p-1 hover:bg-gold-500 rounded-full">
                <X size={20} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gold-50/30">
              {aiMessages.length === 0 && (
                <div className="text-center py-10 text-gold-400">
                  <p className="text-sm italic">Ask me anything about the Quran, Surahs, or Ayahs.</p>
                </div>
              )}
              {aiMessages.map((msg, i) => (
                <div key={i} className={cn(
                  "max-w-[85%] p-3 rounded-2xl text-sm",
                  msg.role === 'user' 
                    ? "bg-gold-600 text-white ml-auto rounded-tr-none" 
                    : "bg-white text-gold-900 shadow-sm border border-gold-100 rounded-tl-none"
                )}>
                  <div className="prose prose-sm prose-gold max-w-none">
                    <ReactMarkdown>
                      {msg.content}
                    </ReactMarkdown>
                  </div>
                </div>
              ))}
              {isAiLoading && (
                <div className="bg-white text-gold-900 shadow-sm border border-gold-100 p-3 rounded-2xl rounded-tl-none w-16 flex justify-center">
                  <div className="flex gap-1">
                    <div className="w-1 h-1 bg-gold-400 rounded-full animate-bounce"></div>
                    <div className="w-1 h-1 bg-gold-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                    <div className="w-1 h-1 bg-gold-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                  </div>
                </div>
              )}
            </div>
            
            <div className="p-4 border-t border-gold-100 bg-white">
              <div className="flex gap-2">
                <input 
                  type="text" 
                  placeholder="Type your question..."
                  className="flex-1 p-2 bg-gold-50 border border-gold-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gold-400 text-sm"
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAISend()}
                />
                <button 
                  onClick={handleAISend}
                  disabled={isAiLoading || !aiInput.trim()}
                  className="bg-gold-600 text-white p-2 rounded-xl hover:bg-gold-700 disabled:opacity-50 transition-colors"
                >
                  <Send size={20} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
