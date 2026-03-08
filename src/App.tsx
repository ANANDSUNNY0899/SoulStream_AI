/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  Video, 
  Type as TypeIcon, 
  Send, 
  Loader2, 
  Play, 
  Download, 
  RefreshCw,
  Share,
  Share2,
  Youtube,
  Instagram,
  Cpu,
  Heart,
  Brain,
  ChevronRight,
  Key,
  Volume2,
  Mic,
  Palette,
  Layers,
  Zap,
  DollarSign,
  Star,
  Users,
  ArrowRight,
  CheckCircle2,
  Globe,
  Music
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { GeminiService } from './services/gemini';
import { authService, type User } from './services/auth';
import { ShareModal } from './components/ShareModal';
import { PricingModal } from './components/PricingModal';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Global window augmentation for AI Studio API Key selection
declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

interface ScriptData {
  title: string;
  hook: string;
  content: string;
  cta: string;
  visualPrompts: string[];
}

const VIBES = [
  { id: 'ethereal', label: 'Ethereal', color: 'bg-purple-100 text-purple-700' },
  { id: 'cinematic', label: 'Cinematic', color: 'bg-blue-100 text-blue-700' },
  { id: 'minimalist', label: 'Minimalist', color: 'bg-stone-100 text-stone-700' },
  { id: 'cyberpunk', label: 'Cyberpunk', color: 'bg-pink-100 text-pink-700' },
  { id: 'nature', label: 'Nature', color: 'bg-green-100 text-green-700' }
];

const TESTIMONIALS = [
  { name: "Aria Moon", role: "Spiritual Coach", text: "SoulStream transformed my daily Reels workflow. I went from 2 hours of editing to 2 minutes.", avatar: "https://picsum.photos/seed/aria/100/100" },
  { name: "Dr. Julian", role: "Psychologist", text: "The visual vibes perfectly capture the mood of my therapeutic content. Truly a game changer.", avatar: "https://picsum.photos/seed/julian/100/100" },
  { name: "Tech Nomad", role: "Content Creator", text: "The 1080p export is crisp. Best AI video tool for vertical content right now.", avatar: "https://picsum.photos/seed/tech/100/100" }
];

const GALLERY = [
  { title: "Inner Peace", vibe: "Ethereal", url: "https://picsum.photos/seed/peace/400/600" },
  { title: "Future Mind", vibe: "Cyberpunk", url: "https://picsum.photos/seed/cyber/400/600" },
  { title: "Forest Breath", vibe: "Nature", url: "https://picsum.photos/seed/forest/400/600" },
  { title: "Deep Focus", vibe: "Minimalist", url: "https://picsum.photos/seed/focus/400/600" }
];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [myVideos, setMyVideos] = useState<any[]>([]);
  const [showLibrary, setShowLibrary] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showPricingModal, setShowPricingModal] = useState(false);
  const [isPostingToYouTube, setIsPostingToYouTube] = useState(false);

  const [input, setInput] = useState('');
  const [type, setType] = useState<'spiritual' | 'psychology' | 'tech'>('spiritual');
  const [vibe, setVibe] = useState('ethereal');
  const [resolution, setResolution] = useState<'720p' | '1080p'>('720p');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('9:16');
  const [loading, setLoading] = useState(false);
  const [script, setScript] = useState<ScriptData | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [rawVideoUrl, setRawVideoUrl] = useState<string | null>(null);
  const [videoLoading, setVideoLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [isMerging, setIsMerging] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    checkApiKey();
    checkAuth();

    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'YOUTUBE_AUTH_SUCCESS') {
        alert("YouTube connected! You can now post your video.");
        checkAuth(); // Refresh user state
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const checkAuth = async () => {
    try {
      const user = await authService.me();
      if (user) {
        setUser(user);
        if (user.preferences) {
          setType(user.preferences.type || 'spiritual');
          setVibe(user.preferences.vibe || 'ethereal');
          setResolution(user.preferences.resolution || '720p');
          setAspectRatio(user.preferences.aspectRatio || '9:16');
        }
        fetchMyVideos();
      }
    } catch (err) {
      console.error("Auth check failed", err);
    }
  };

  const fetchMyVideos = async () => {
    try {
      const videos = await authService.getVideos();
      // Ensure unique IDs just in case the database returns duplicates
      const uniqueVideos = Array.from(new Map(videos.map(v => [v.id, v])).values());
      setMyVideos(uniqueVideos);
    } catch (err) {
      console.error("Failed to fetch videos", err);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setError(null);
    try {
      const user = authMode === 'login' 
        ? await authService.login(authEmail, authPassword)
        : await authService.signup(authEmail, authPassword);
      setUser(user);
      setShowAuthModal(false);
      fetchMyVideos();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await authService.logout();
    setUser(null);
    setMyVideos([]);
  };

  const saveCurrentVideo = async () => {
    if (!user || !videoUrl || !script) return;
    try {
      await authService.saveVideo({
        title: script.title,
        url: rawVideoUrl || videoUrl,
        script: script,
        cost: 1.0
      });
      alert("Video saved to your library!");
      checkAuth(); // Refresh user credits and videos
    } catch (err) {
      console.error(err);
      setError("Failed to save video.");
    }
  };

  const handleBuyCredits = async (amount: number, price: string) => {
    try {
      const newCredits = await authService.addCredits(amount);
      setUser(prev => prev ? { ...prev, credits: newCredits } : null);
      setShowPricingModal(false);
      alert(`Successfully added ${amount} credits for ${price}!`);
    } catch (err) {
      console.error(err);
      setError("Failed to add credits.");
    }
  };

  const updatePreferences = async (newPrefs: any) => {
    if (!user) return;
    try {
      await authService.savePreferences({ ...user.preferences, ...newPrefs });
      setUser({ ...user, preferences: { ...user.preferences, ...newPrefs } });
    } catch (err) {
      console.error("Failed to save preferences", err);
    }
  };

  const checkApiKey = async () => {
    if (window.aistudio) {
      const selected = await window.aistudio.hasSelectedApiKey();
      setHasApiKey(selected);
    }
  };

  const handleOpenKeySelector = async () => {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
      setHasApiKey(true); // Assume success as per guidelines
    }
  };

  const generateScript = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const service = new GeminiService();
      const data = await service.generateScript(input, type, vibe);
      setScript(data);
      setAudioUrl(null); // Reset audio for new script
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes("PERMISSION_DENIED") || err.message?.includes("API_KEY_MISSING")) {
        setHasApiKey(false);
        setError("Permission denied. Please select a valid API key using the 'Setup Video Engine' button.");
      } else {
        setError("Failed to generate script. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const generateVoiceover = async () => {
    if (!script) return;
    setAudioLoading(true);
    setError(null);
    try {
      const service = new GeminiService();
      const { url, base64 } = await service.generateVoiceover(`${script.hook}. ${script.content}. ${script.cta}`);
      setAudioUrl(url);
      setAudioBase64(base64);
    } catch (err: any) {
      console.error(err);
      const msg = err.message || "";
      if (msg.includes("generativelanguage.googleapis.com") || msg.includes("SERVICE_DISABLED")) {
        setError("The Generative Language API is disabled. Please enable it to use the Voiceover feature.");
      } else {
        setError("Voiceover generation failed. Please try again.");
      }
    } finally {
      setAudioLoading(false);
    }
  };

  const generateVideo = async (prompt: string) => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }

    if (user.credits <= 0) {
      setShowPricingModal(true);
      return;
    }

    if (!hasApiKey) {
      await handleOpenKeySelector();
    }
    
    setVideoLoading(true);
    setError(null);
    try {
      const service = new GeminiService();
      const url = await service.generateVideo(prompt, resolution, aspectRatio);
      setRawVideoUrl(url);

      // Fetch the video as a blob to bypass CORS/Auth issues in <video> tag
      const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
      const response = await fetch(url, {
        headers: { 'x-goog-api-key': apiKey || '' }
      });
      if (!response.ok) throw new Error("Failed to fetch video for preview");
      const blob = await response.blob();
      const localUrl = URL.createObjectURL(blob);
      setVideoUrl(localUrl);
    } catch (err: any) {
      console.error(err);
      const msg = err.message || "";
      if (msg.includes("generativelanguage.googleapis.com") || msg.includes("SERVICE_DISABLED")) {
        setError("The Generative Language API is disabled in your project. Please enable it in the Google Cloud Console to continue.");
      } else if (msg.includes("Requested entity was not found") || msg.includes("PERMISSION_DENIED")) {
        setHasApiKey(false);
        setError("API Key session expired or permission denied. Please select your key again.");
      } else {
        setError("Video generation failed. This can take a few minutes.");
      }
    } finally {
      setVideoLoading(false);
    }
  };

  const generateFullManifestation = async (prompt: string) => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }

    if (user.credits <= 0) {
      setShowPricingModal(true);
      return;
    }

    if (!hasApiKey) {
      await handleOpenKeySelector();
    }

    setVideoLoading(true);
    setError(null);
    try {
      const service = new GeminiService();
      
      // 1. Generate Voiceover if not already done
      let currentAudioBase64 = audioBase64;
      if (!currentAudioBase64) {
        setAudioLoading(true);
        const { url: aUrl, base64: aBase64 } = await service.generateVoiceover(`${script!.hook}. ${script!.content}. ${script!.cta}`);
        setAudioUrl(aUrl);
        setAudioBase64(aBase64);
        currentAudioBase64 = aBase64;
        setAudioLoading(false);
      }

      // 2. Generate Video
      const vUrl = await service.generateVideo(prompt, resolution, aspectRatio);
      setRawVideoUrl(vUrl);

      // Fetch for preview
      const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
      const vResponse = await fetch(vUrl, {
        headers: { 'x-goog-api-key': apiKey || '' }
      });
      if (!vResponse.ok) throw new Error("Failed to fetch video for preview");
      const vBlob = await vResponse.blob();
      const localVUrl = URL.createObjectURL(vBlob);
      setVideoUrl(localVUrl);

      // 3. Merge
      setIsMerging(true);
      const currentApiKey = (window as any).process?.env?.API_KEY || process.env.API_KEY || process.env.GEMINI_API_KEY;
      
      const response = await fetch("/api/video/merge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          videoUrl: vUrl, 
          audioData: currentAudioBase64,
          apiKey: currentApiKey
        }),
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Merge failed");
      }
      
      const data = await response.json();
      const mergedUrl = data.url;
      setVideoUrl(mergedUrl);
      setRawVideoUrl(null);
      // We keep the audioUrl/base64 in state so they can reuse it for other scenes if they want
      alert("Full manifestation complete! Audio and Video combined.");
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Full manifestation failed.");
    } finally {
      setVideoLoading(false);
      setAudioLoading(false);
      setIsMerging(false);
    }
  };

  const mergeVideoAndAudio = async () => {
    // Prefer rawVideoUrl (Google URL) if available, otherwise use videoUrl (which might be a local /uploads/ URL)
    const targetVideoUrl = rawVideoUrl || videoUrl;
    if (!targetVideoUrl || !audioBase64) {
      setError("Missing video or audio for manifestation.");
      return;
    }
    
    if (targetVideoUrl.startsWith('blob:')) {
      setError("Cannot merge with a temporary preview. Please wait for the high-quality source to be ready or select a video from your library.");
      return;
    }

    setIsMerging(true);
    setError(null);
    try {
      // Always get the latest key
      const apiKey = (window as any).process?.env?.API_KEY || process.env.API_KEY || process.env.GEMINI_API_KEY;
      
      console.log("Merging video:", targetVideoUrl);
      
      const response = await fetch("/api/video/merge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          videoUrl: targetVideoUrl, 
          audioData: audioBase64,
          apiKey: apiKey
        }),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Merge failed");
      }
      const data = await response.json();
      const mergedUrl = data.url;
      setVideoUrl(mergedUrl);
      setRawVideoUrl(null); 
      setAudioUrl(null);
      setAudioBase64(null);
      alert("Audio and Video merged successfully!");
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to merge video and audio.");
    } finally {
      setIsMerging(false);
    }
  };

  const downloadVideo = async () => {
    if (!videoUrl) return;
    
    try {
      // If it's a local blob or a public upload, we can download directly
      if (videoUrl.startsWith('blob:') || videoUrl.startsWith('/uploads/')) {
        const a = document.createElement('a');
        a.href = videoUrl;
        a.download = `soulstream-${Date.now()}.mp4`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        if (user) saveCurrentVideo();
        return;
      }

      const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
      if (!apiKey) throw new Error("API key missing");

      const response = await fetch(videoUrl, {
        method: 'GET',
        headers: {
          'x-goog-api-key': apiKey,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        if (errorData.error?.message?.includes("generativelanguage.googleapis.com")) {
          setError("API Disabled: Please enable the Generative Language API in your Google Cloud project.");
          return;
        }
        throw new Error('Download failed');
      }

      const blob = await response.blob();
      
      // Auto-save to library on download if logged in
      if (user) {
        saveCurrentVideo();
      }

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `soulstream-${Date.now()}.mp4`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Download error:', err);
      setError("Failed to download video. Please check if the Generative Language API is enabled.");
    }
  };

  const shareVideo = () => {
    if (!videoUrl) return;
    setShowShareModal(true);
  };

  const postToYouTube = async () => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }

    if (!videoUrl || !script) return;

    setIsPostingToYouTube(true);
    setError(null);

    try {
      // Check if YouTube is connected
      const currentUser = await authService.me();
      if (!currentUser?.preferences) { // Using preferences as a proxy for "is user data loaded"
        // This is a bit weak, let's just try the call
      }

      await authService.uploadToYouTube(
        rawVideoUrl || videoUrl,
        script.title,
        `${script.hook}\n\n${script.content}\n\n${script.cta}\n\nGenerated with SoulStream AI`
      );
      alert("Video successfully posted to YouTube Shorts!");
    } catch (err: any) {
      console.error("YouTube upload error", err);
      if (err.message.includes("YouTube not connected")) {
        try {
          const url = await authService.getYouTubeAuthUrl();
          window.open(url, 'youtube_auth', 'width=600,height=600');
        } catch (authErr: any) {
          setError(authErr.message);
        }
      } else {
        setError(err.message);
      }
    } finally {
      setIsPostingToYouTube(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f0] text-[#1a1a1a] font-serif selection:bg-[#5A5A40] selection:text-white">
      {/* Navigation */}
      <nav className="border-b border-black/10 px-6 py-4 flex justify-between items-center bg-white/50 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-[#5A5A40] rounded-full flex items-center justify-center">
            <Sparkles className="text-white w-4 h-4" />
          </div>
          <span className="text-xl font-semibold tracking-tight">SoulStream AI</span>
          <span className="ml-2 px-2 py-0.5 bg-[#5A5A40]/10 text-[#5A5A40] text-[10px] font-bold uppercase tracking-widest rounded-full border border-[#5A5A40]/20">Pro</span>
        </div>
        <div className="flex items-center gap-6">
          <div className="hidden md:flex items-center gap-4 text-xs font-sans font-bold uppercase tracking-widest text-[#5A5A40]/40">
            {user ? (
              <div className="flex items-center gap-4">
                <span className="text-[#5A5A40]">Hi, {user.email.split('@')[0]}</span>
                <button onClick={() => setShowLibrary(true)} className="hover:text-[#5A5A40] transition-colors flex items-center gap-1"><Layers size={14} /> My Library</button>
                <div className="w-px h-4 bg-black/10" />
                <button 
                  onClick={() => setShowPricingModal(true)}
                  className="flex items-center gap-1 text-[#5A5A40] hover:opacity-70 transition-opacity"
                >
                  <Zap size={14} className="fill-[#5A5A40]" /> 
                  <span className="font-bold">{user.credits}</span> Credits Left
                </button>
                <div className="w-px h-4 bg-black/10" />
                <button onClick={handleLogout} className="hover:text-[#5A5A40] transition-colors">Logout</button>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <button onClick={() => setShowPricingModal(true)} className="hover:text-[#5A5A40] transition-colors flex items-center gap-1"><DollarSign size={14} /> Pricing</button>
                <div className="w-px h-4 bg-black/10" />
                <button onClick={() => setShowAuthModal(true)} className="hover:text-[#5A5A40] transition-colors">Login / Signup</button>
              </div>
            )}
          </div>
          {!hasApiKey && (
            <button 
              onClick={handleOpenKeySelector}
              className="flex items-center gap-2 text-xs uppercase tracking-widest font-sans font-semibold text-[#5A5A40] hover:opacity-70 transition-opacity bg-[#5A5A40]/5 px-4 py-2 rounded-full border border-[#5A5A40]/10"
            >
              <Key size={14} />
              Setup Engine
            </button>
          )}
          <div className="flex gap-4 text-[#5A5A40]/60">
            <Youtube size={20} className="hover:text-[#5A5A40] cursor-pointer transition-colors" />
            <Instagram size={20} className="hover:text-[#5A5A40] cursor-pointer transition-colors" />
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* Hero Section */}
        <section className="mb-24 text-center max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#5A5A40]/5 border border-[#5A5A40]/10 text-[#5A5A40] text-xs font-sans font-bold uppercase tracking-widest mb-8"
          >
            <Star size={14} className="fill-[#5A5A40]" />
            The Future of AI Manifestation
          </motion.div>
          <h1 className="text-7xl font-light leading-[1.1] mb-8">
            Manifest <span className="italic">Cinematic</span> Backgrounds for Reels.
          </h1>
          <p className="text-[#5A5A40] font-sans text-xl opacity-60 leading-relaxed mb-12">
            The world's first AI studio designed to generate atmospheric background clips for your spoken scripts. Optimized for Instagram Reels and YouTube Shorts.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <button 
              onClick={() => document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' })}
              className="px-8 py-4 bg-[#5A5A40] text-white rounded-full font-sans font-bold hover:scale-105 transition-all shadow-xl shadow-[#5A5A40]/20 flex items-center gap-2"
            >
              Start Creating <ArrowRight size={18} />
            </button>
            <button 
              onClick={() => document.getElementById('gallery')?.scrollIntoView({ behavior: 'smooth' })}
              className="px-8 py-4 bg-white border border-black/5 rounded-full font-sans font-bold hover:bg-black/5 transition-all"
            >
              View Gallery
            </button>
          </div>
        </section>

        <div id="studio" className="grid lg:grid-cols-12 gap-12 mb-32">
          
          {/* Left Column: Input & Controls */}
          <div className="lg:col-span-4 space-y-8">
            <section>
              <h1 className="text-5xl font-light leading-tight mb-4">
                The <span className="italic">Creator's</span> Sanctuary.
              </h1>
              <p className="text-[#5A5A40] font-sans text-lg opacity-80">
                Automate your spiritual and psychological content empire with AI.
              </p>
            </section>

            <div className="space-y-8 bg-white p-8 rounded-[40px] shadow-sm border border-black/5">
              {/* Niche Selector */}
              <div className="space-y-3">
                <label className="text-[10px] uppercase tracking-[0.2em] text-[#5A5A40]/40 font-sans font-bold px-2">Content Niche</label>
                <div className="flex flex-wrap gap-2 p-1 bg-[#f5f5f0] rounded-3xl">
                  {[
                    { id: 'spiritual', icon: Heart, label: 'Spiritual' },
                    { id: 'psychology', icon: Brain, label: 'Psychology' },
                    { id: 'tech', icon: Cpu, label: 'Tech' }
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => {
                        setType(t.id as any);
                        updatePreferences({ type: t.id });
                      }}
                      className={cn(
                        "flex items-center gap-2 px-4 py-2 rounded-full text-xs font-sans font-semibold transition-all",
                        type === t.id ? "bg-white text-[#5A5A40] shadow-sm" : "text-[#5A5A40]/40 hover:text-[#5A5A40]"
                      )}
                    >
                      <t.icon size={14} />
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Vibe Selector */}
              <div className="space-y-3">
                <label className="text-[10px] uppercase tracking-[0.2em] text-[#5A5A40]/40 font-sans font-bold px-2">Visual Vibe</label>
                <div className="flex flex-wrap gap-2">
                  {VIBES.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => {
                        setVibe(v.id);
                        updatePreferences({ vibe: v.id });
                      }}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-[10px] font-sans font-bold uppercase tracking-widest transition-all border",
                        vibe === v.id ? `${v.color} border-transparent shadow-sm` : "bg-transparent text-[#5A5A40]/40 border-black/5 hover:border-[#5A5A40]/20"
                      )}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Export Settings */}
              <div className="space-y-4 p-6 bg-[#f5f5f0] rounded-[32px] border border-black/5">
                <label className="text-[10px] uppercase tracking-[0.2em] text-[#5A5A40]/40 font-sans font-bold px-2">Export Settings</label>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <span className="text-[10px] font-sans font-bold text-[#5A5A40]/60 px-2">Resolution</span>
                    <select 
                      value={resolution}
                      onChange={(e) => {
                        const val = e.target.value as any;
                        setResolution(val);
                        updatePreferences({ resolution: val });
                      }}
                      className="w-full bg-white border-none rounded-2xl py-2 px-3 text-xs font-sans font-semibold text-[#5A5A40] focus:ring-2 focus:ring-[#5A5A40]/10"
                    >
                      <option value="720p">720p (Fast)</option>
                      <option value="1080p">1080p (HQ)</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <span className="text-[10px] font-sans font-bold text-[#5A5A40]/60 px-2">Aspect Ratio</span>
                    <select 
                      value={aspectRatio}
                      onChange={(e) => {
                        const val = e.target.value as any;
                        setAspectRatio(val);
                        updatePreferences({ aspectRatio: val });
                      }}
                      className="w-full bg-white border-none rounded-2xl py-2 px-3 text-xs font-sans font-semibold text-[#5A5A40] focus:ring-2 focus:ring-[#5A5A40]/10"
                    >
                      <option value="9:16">9:16 (Shorts)</option>
                      <option value="16:9">16:9 (Video)</option>
                    </select>
                  </div>
                </div>

                <div className="pt-2">
                  <div className="flex items-center justify-between px-2">
                    <span className="text-[10px] font-sans font-bold text-[#5A5A40]/60">Frame Rate</span>
                    <span className="text-[10px] font-sans font-bold text-[#5A5A40]/30 bg-white px-2 py-0.5 rounded-full">Auto (24fps)</span>
                  </div>
                </div>
              </div>

              {/* Input Area */}
              <div className="space-y-3">
                <label className="text-[10px] uppercase tracking-[0.2em] text-[#5A5A40]/40 font-sans font-bold px-2">Core Idea</label>
                <div className="relative">
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="E.g. The psychology of letting go..."
                    className="w-full h-48 p-5 bg-[#f5f5f0] rounded-[32px] border-none focus:ring-2 focus:ring-[#5A5A40]/10 resize-none font-sans text-lg placeholder:text-[#5A5A40]/20"
                  />
                  <button
                    onClick={generateScript}
                    disabled={loading || !input.trim()}
                    className="absolute bottom-4 right-4 bg-[#5A5A40] text-white w-12 h-12 rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100 shadow-lg shadow-[#5A5A40]/20"
                  >
                    {loading ? <Loader2 className="animate-spin" /> : <Send size={20} />}
                  </button>
                </div>
              </div>
            </div>

            {error && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-6 bg-red-50 text-red-700 rounded-3xl border border-red-100 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-1 p-1 bg-red-100 rounded-full">
                    <RefreshCw size={14} className="text-red-600" />
                  </div>
                  <p className="font-sans text-sm font-medium leading-relaxed">{error}</p>
                </div>
                {error.includes("Generative Language API") && (
                  <a 
                    href="https://console.developers.google.com/apis/api/generativelanguage.googleapis.com/overview" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest bg-red-600 text-white px-4 py-2 rounded-full hover:bg-red-700 transition-colors"
                  >
                    Enable API Now
                    <ChevronRight size={14} />
                  </a>
                )}
              </motion.div>
            )}
          </div>

          {/* Right Column: Studio Workspace */}
          <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              {script ? (
                <motion.div
                  key="script-view"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-12"
                >
                  {/* Studio Header */}
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                    <div>
                      <span className="text-[10px] uppercase tracking-[0.4em] text-[#5A5A40]/40 font-sans font-bold">Studio Workspace</span>
                      <h2 className="text-4xl mt-2 font-light">{script.title}</h2>
                    </div>
                    <div className="flex gap-3">
                      <button 
                        onClick={generateVoiceover}
                        disabled={audioLoading}
                        className="flex items-center gap-2 bg-white border border-black/5 px-6 py-3 rounded-full text-xs font-sans font-bold uppercase tracking-widest hover:bg-[#5A5A40] hover:text-white transition-all disabled:opacity-50"
                      >
                        {audioLoading ? <Loader2 className="animate-spin" size={16} /> : <Mic size={16} />}
                        {audioUrl ? 'Regenerate Voice' : 'Generate Voiceover'}
                      </button>
                      <button 
                        onClick={() => setScript(null)}
                        className="p-3 bg-white border border-black/5 rounded-full text-[#5A5A40]/40 hover:text-[#5A5A40] transition-colors"
                      >
                        <RefreshCw size={20} />
                      </button>
                    </div>
                  </div>

                  {/* Audio Player */}
                  {audioUrl && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="bg-[#5A5A40] text-white p-6 rounded-[32px] flex items-center gap-6 shadow-xl shadow-[#5A5A40]/10"
                    >
                      <div className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center">
                        <Volume2 size={24} />
                      </div>
                      <div className="flex-1">
                        <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-sans font-bold mb-2">AI Voiceover Ready</p>
                        <audio key={audioUrl} src={audioUrl} controls className="w-full h-8 accent-white" />
                      </div>
                    </motion.div>
                  )}

                  {/* Script Content */}
                  <div className="grid md:grid-cols-2 gap-8">
                    <div className="bg-white p-10 rounded-[40px] shadow-sm border border-black/5 space-y-8">
                      <div className="space-y-6 font-sans">
                        <div className="p-5 bg-[#f5f5f0] rounded-2xl border-l-4 border-[#5A5A40]">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-[#5A5A40]/40 mb-2">The Hook (0-3s)</p>
                          <p className="text-xl italic leading-relaxed">"{script.hook}"</p>
                        </div>

                        <div className="prose prose-stone max-w-none">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-[#5A5A40]/40 mb-3">Main Narrative</p>
                          <p className="text-lg leading-relaxed text-[#1a1a1a]/80">{script.content}</p>
                        </div>

                        <div className="pt-6 border-t border-black/5">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-[#5A5A40]/40 mb-2">Call to Action</p>
                          <p className="text-lg font-medium">{script.cta}</p>
                        </div>
                      </div>
                    </div>

                    {/* Visual Manifestations */}
                    <div className="space-y-6">
                      <div className="flex items-center justify-between px-2">
                        <h3 className="text-2xl font-light">Visual Scenes</h3>
                        <span className="text-[10px] uppercase tracking-[0.2em] text-[#5A5A40]/40 font-sans font-bold">Manifest Visuals</span>
                      </div>
                      <div className="grid gap-4">
                        {script.visualPrompts.map((prompt, idx) => (
                          <motion.div 
                            key={`vprompt-${idx}-${prompt.substring(0, 20).replace(/\s+/g, '-')}`}
                            whileHover={{ x: 4 }}
                    className="bg-white p-6 rounded-[32px] border border-black/5 flex flex-col gap-4 group hover:border-[#5A5A40]/30 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#f5f5f0] flex items-center justify-center text-[10px] font-bold text-[#5A5A40] group-hover:bg-[#5A5A40] group-hover:text-white transition-colors">
                        0{idx + 1}
                      </div>
                      <p className="text-xs font-sans text-[#5A5A40]/60 italic line-clamp-2">"{prompt}"</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button 
                        onClick={() => generateVideo(prompt)}
                        disabled={videoLoading || audioLoading || isMerging}
                        className="flex items-center justify-center gap-2 bg-[#f5f5f0] group-hover:bg-[#5A5A40]/10 py-3 rounded-full font-sans font-bold transition-all disabled:opacity-50"
                      >
                        {videoLoading ? <Loader2 className="animate-spin w-4 h-4" /> : (
                          <>
                            <Video size={14} className="text-[#5A5A40]" />
                            <span className="text-[9px] uppercase tracking-widest text-[#5A5A40]">Visual Only</span>
                          </>
                        )}
                      </button>
                      <button 
                        onClick={() => generateFullManifestation(prompt)}
                        disabled={videoLoading || audioLoading || isMerging}
                        className="flex items-center justify-center gap-2 bg-[#5A5A40] text-white py-3 rounded-full font-sans font-bold transition-all disabled:opacity-50 shadow-lg shadow-[#5A5A40]/10"
                      >
                        {(videoLoading || audioLoading || isMerging) ? <Loader2 className="animate-spin w-4 h-4" /> : (
                          <>
                            <Zap size={14} className="fill-white" />
                            <span className="text-[9px] uppercase tracking-widest">Manifest Reel</span>
                          </>
                        )}
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="empty-state"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-full min-h-[600px] border-2 border-dashed border-black/10 rounded-[40px] flex flex-col items-center justify-center p-12 text-center bg-white/30"
                >
                  <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mb-8 shadow-sm">
                    <Layers className="text-[#5A5A40]/20 w-10 h-10" />
                  </div>
                  <h3 className="text-3xl font-light mb-4">Your Content Studio Awaits.</h3>
                  <p className="text-[#5A5A40]/60 font-sans max-w-sm text-lg">
                    Select your niche and visual vibe, then share your core idea to manifest a complete content package.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* How It Works Section */}
        <section className="py-24 border-t border-black/5">
          <div className="text-center mb-16">
            <span className="text-[10px] uppercase tracking-[0.4em] text-[#5A5A40]/40 font-sans font-bold">The Process</span>
            <h2 className="text-4xl mt-2 font-light">From Thought to <span className="italic">Reality</span></h2>
          </div>
          <div className="grid md:grid-cols-3 gap-12">
            {[
              { id: 'ideate', icon: TypeIcon, title: "Ideate", desc: "Share your core concept. Our AI generates a compelling script optimized for short-form vertical video." },
              { id: 'narrate', icon: Mic, title: "Narrate", desc: "Generate high-fidelity AI voiceovers that resonate with your audience's emotions." },
              { id: 'manifest', icon: Video, title: "Manifest", desc: "Convert visual prompts into cinematic background clips tailored for Reels and Shorts." }
            ].map((step) => (
              <div key={`how-it-works-${step.id}`} className="space-y-4 text-center group">
                <div className="w-16 h-16 bg-white rounded-3xl flex items-center justify-center mx-auto shadow-sm group-hover:bg-[#5A5A40] group-hover:text-white transition-all">
                  <step.icon size={24} />
                </div>
                <h3 className="text-xl font-medium">{step.title}</h3>
                <p className="text-[#5A5A40]/60 font-sans text-sm leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Gallery Section */}
        <section id="gallery" className="py-24 border-t border-black/5">
          <div className="flex justify-between items-end mb-12">
            <div>
              <span className="text-[10px] uppercase tracking-[0.4em] text-[#5A5A40]/40 font-sans font-bold">Inspiration</span>
              <h2 className="text-4xl mt-2 font-light">Recent <span className="italic">Manifestations</span></h2>
            </div>
            <button className="text-xs font-sans font-bold uppercase tracking-widest text-[#5A5A40] hover:opacity-60 transition-opacity flex items-center gap-2">
              View All <ChevronRight size={14} />
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {GALLERY.map((item, i) => (
              <motion.div 
                key={`gallery-item-${i}-${item.title.replace(/\s+/g, '-').toLowerCase()}`}
                whileHover={{ y: -8 }}
                className="group relative aspect-[3/4] rounded-[32px] overflow-hidden shadow-lg"
              >
                <img src={item.url} alt={item.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" referrerPolicy="no-referrer" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-6 flex flex-col justify-end text-white">
                  <span className="text-[10px] uppercase tracking-widest font-sans font-bold opacity-60 mb-1">{item.vibe}</span>
                  <h4 className="text-xl font-light">{item.title}</h4>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Testimonials Section */}
        <section className="py-24 border-t border-black/5">
          <div className="grid md:grid-cols-3 gap-8">
            {TESTIMONIALS.map((t, i) => (
              <div key={`testimonial-card-${i}-${t.name.replace(/\s+/g, '-').toLowerCase()}`} className="bg-white p-8 rounded-[40px] border border-black/5 space-y-6">
                <div className="flex items-center gap-4">
                  <img src={t.avatar} alt={t.name} className="w-12 h-12 rounded-full" referrerPolicy="no-referrer" />
                  <div>
                    <h4 className="font-sans font-bold text-sm">{t.name}</h4>
                    <p className="text-[10px] uppercase tracking-widest text-[#5A5A40]/40 font-sans font-bold">{t.role}</p>
                  </div>
                </div>
                <p className="text-[#5A5A40]/80 italic leading-relaxed">"{t.text}"</p>
                <div className="flex gap-1 text-yellow-400">
                  {[...Array(5)].map((_, starIdx) => <Star key={`star-${i}-${starIdx}`} size={12} className="fill-current" />)}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-24 bg-[#5A5A40] rounded-[60px] text-center text-white px-8 overflow-hidden relative">
          <div className="absolute inset-0 opacity-10 pointer-events-none">
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent" />
          </div>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            className="relative z-10"
          >
            <h2 className="text-5xl font-light mb-8">Ready to build your <span className="italic">empire</span>?</h2>
            <p className="text-white/60 font-sans text-lg max-w-xl mx-auto mb-12">
              Join thousands of creators who are already manifesting their digital legacy with SoulStream AI.
            </p>
            <button 
              onClick={() => document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' })}
              className="px-12 py-5 bg-white text-[#5A5A40] rounded-full font-sans font-bold hover:scale-105 transition-all shadow-2xl"
            >
              Get Started for Free
            </button>
          </motion.div>
        </section>
      </main>

      {/* Video Preview Modal */}
      <AnimatePresence>
        {(videoLoading || isMerging) && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-xl z-[200] flex flex-col items-center justify-center text-white p-6"
          >
            <div className="relative w-24 h-24 mb-8">
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 border-4 border-white/20 border-t-white rounded-full"
              />
              {isMerging ? <Music className="absolute inset-0 m-auto w-8 h-8" /> : <Video className="absolute inset-0 m-auto w-8 h-8" />}
            </div>
            <h2 className="text-3xl font-light mb-4">
              {isMerging ? "Merging audio & video..." : "Generating your vision..."}
            </h2>
            <div className="max-w-md text-center space-y-2 opacity-60 font-sans">
              <p>
                {isMerging 
                  ? "Combining your manifest voice with the visual stream." 
                  : "Our AI is painting each frame with light and intention."}
              </p>
              <p className="text-sm italic">This usually takes about 1-2 minutes. Please keep this window open.</p>
            </div>
          </motion.div>
        )}

        {videoUrl && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/95 backdrop-blur-2xl z-[100] flex items-center justify-center p-4 md:p-12"
          >
            <div className="max-w-4xl w-full grid md:grid-cols-2 gap-12 items-center">
              <div className={cn(
                "bg-black rounded-[32px] overflow-hidden shadow-2xl border border-white/10 relative group",
                aspectRatio === '9:16' ? "aspect-[9/16]" : "aspect-[16/9]"
              )}>
                <video 
                  src={videoUrl} 
                  autoPlay 
                  loop 
                  controls 
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="text-white space-y-8">
                <div>
                  <span className="text-[11px] uppercase tracking-[0.2em] text-white/40 font-sans font-bold">Preview Ready</span>
                  <h2 className="text-5xl mt-2 font-light">Your visual is <span className="italic">manifested</span>.</h2>
                </div>
                
                <div className="space-y-4">
                  <button 
                    onClick={downloadVideo}
                    className="flex items-center justify-center gap-3 w-full bg-white text-black py-4 rounded-full font-sans font-bold hover:scale-[1.02] active:scale-[0.98] transition-all"
                  >
                    <Download size={20} />
                    Download Video
                  </button>
                  {audioUrl && (
                    <button 
                      onClick={mergeVideoAndAudio}
                      disabled={isMerging}
                      className="flex items-center justify-center gap-3 w-full bg-[#5A5A40] text-white py-4 rounded-full font-sans font-bold hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 shadow-lg shadow-[#5A5A40]/20"
                    >
                      {isMerging ? <Loader2 className="animate-spin" /> : <Music size={20} />}
                      Merge Background & Voice
                    </button>
                  )}
                  {user && (
                    <button 
                      onClick={saveCurrentVideo}
                      className="flex items-center justify-center gap-3 w-full bg-white/10 text-white py-4 rounded-full font-sans font-bold hover:bg-white/20 transition-all"
                    >
                      <CheckCircle2 size={20} />
                      Save to Library
                    </button>
                  )}
                  <button 
                    onClick={shareVideo}
                    className="flex items-center justify-center gap-3 w-full bg-white/10 text-white py-4 rounded-full font-sans font-bold hover:bg-white/20 transition-all"
                  >
                    <Share2 size={20} />
                    Share & Optimize
                  </button>
                  <button 
                    onClick={postToYouTube}
                    disabled={isPostingToYouTube}
                    className="flex items-center justify-center gap-3 w-full bg-red-600 text-white py-4 rounded-full font-sans font-bold hover:bg-red-700 transition-all disabled:opacity-50"
                  >
                    {isPostingToYouTube ? <Loader2 className="animate-spin" /> : <Youtube size={20} />}
                    Post to YouTube Shorts
                  </button>
                  <button 
                    onClick={() => setVideoUrl(null)}
                    className="flex items-center justify-center gap-3 w-full bg-white/10 text-white py-4 rounded-full font-sans font-bold hover:bg-white/20 transition-all"
                  >
                    <RefreshCw size={20} />
                    Generate Another
                  </button>
                </div>

                <div className="pt-8 border-t border-white/10">
                  <p className="text-sm text-white/40 font-sans">
                    Tip: Use this clip as a background for your spoken script on Instagram Reels or YouTube Shorts.
                  </p>
                </div>
              </div>
            </div>
            <button 
              onClick={() => setVideoUrl(null)}
              className="absolute top-8 right-8 text-white/40 hover:text-white transition-colors"
            >
              <RefreshCw size={32} className="rotate-45" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <ShareModal 
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        videoUrl={videoUrl || ''}
        script={script}
        onDownload={downloadVideo}
      />

      <PricingModal 
        isOpen={showPricingModal}
        onClose={() => setShowPricingModal(false)}
        onSelectPlan={handleBuyCredits}
      />

      {/* Auth Modal */}
      <AnimatePresence>
        {showAuthModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-xl z-[200] flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white w-full max-w-md rounded-[40px] p-10 space-y-8 shadow-2xl"
            >
              <div className="text-center space-y-2">
                <h2 className="text-3xl font-light">{authMode === 'login' ? 'Welcome Back' : 'Create Account'}</h2>
                <p className="text-[#5A5A40]/60 font-sans text-sm">Join the creator sanctuary today.</p>
              </div>

              <form onSubmit={handleAuth} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest font-sans font-bold text-[#5A5A40]/40 px-2">Email Address</label>
                  <input 
                    type="email" 
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className="w-full bg-[#f5f5f0] border-none rounded-2xl p-4 font-sans focus:ring-2 focus:ring-[#5A5A40]/10"
                    placeholder="you@example.com"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest font-sans font-bold text-[#5A5A40]/40 px-2">Password</label>
                  <input 
                    type="password" 
                    required
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full bg-[#f5f5f0] border-none rounded-2xl p-4 font-sans focus:ring-2 focus:ring-[#5A5A40]/10"
                    placeholder="••••••••"
                  />
                </div>
                <button 
                  disabled={authLoading}
                  className="w-full bg-[#5A5A40] text-white py-4 rounded-full font-sans font-bold hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                >
                  {authLoading ? <Loader2 className="animate-spin" /> : (authMode === 'login' ? 'Login' : 'Sign Up')}
                </button>
              </form>

              <div className="text-center">
                <button 
                  onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
                  className="text-xs font-sans font-bold uppercase tracking-widest text-[#5A5A40]/40 hover:text-[#5A5A40] transition-colors"
                >
                  {authMode === 'login' ? "Don't have an account? Sign Up" : "Already have an account? Login"}
                </button>
              </div>

              <button 
                onClick={() => setShowAuthModal(false)}
                className="absolute top-6 right-6 text-[#5A5A40]/20 hover:text-[#5A5A40] transition-colors"
              >
                <RefreshCw size={24} className="rotate-45" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Library Modal */}
      <AnimatePresence>
        {showLibrary && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-xl z-[200] flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="bg-[#f5f5f0] w-full max-w-2xl h-full max-h-[90vh] rounded-[40px] overflow-hidden flex flex-col shadow-2xl"
            >
              <div className="p-10 border-b border-black/5 flex justify-between items-center bg-white">
                <div>
                  <h2 className="text-3xl font-light">My Library</h2>
                  <p className="text-[#5A5A40]/40 font-sans text-xs uppercase tracking-widest font-bold mt-1">Your manifested visions</p>
                </div>
                <button 
                  onClick={() => setShowLibrary(false)}
                  className="p-3 bg-[#f5f5f0] rounded-full text-[#5A5A40]/40 hover:text-[#5A5A40] transition-colors"
                >
                  <RefreshCw size={24} className="rotate-45" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-10 space-y-6">
                {myVideos.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-40">
                    <Video size={48} />
                    <p className="font-sans">Your library is empty. Start manifesting!</p>
                  </div>
                ) : (
                  <div className="grid gap-6">
                    {myVideos.map((v, i) => (
                      <div key={`lib-video-${v.id || 'no-id'}-${v.created_at || 'no-date'}-${i}`} className="bg-white p-6 rounded-[32px] border border-black/5 flex gap-6 items-center group hover:border-[#5A5A40]/30 transition-all">
                        <div className="w-24 aspect-[9/16] bg-black rounded-xl overflow-hidden relative">
                          <video src={v.url} className="w-full h-full object-cover opacity-60" />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <Play size={24} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        </div>
                        <div className="flex-1 space-y-1">
                          <h4 className="text-xl font-light">{v.title}</h4>
                          <div className="flex items-center gap-3">
                            <p className="text-xs text-[#5A5A40]/40 font-sans">{new Date(v.created_at).toLocaleDateString()}</p>
                            <div className="w-1 h-1 bg-[#5A5A40]/20 rounded-full" />
                            <p className="text-xs font-sans font-bold text-[#5A5A40]/60">${v.cost?.toFixed(2) || "0.00"}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => {
                              setVideoUrl(v.url);
                              setRawVideoUrl(null); // Clear raw URL when selecting from library
                              setScript(JSON.parse(v.script));
                              setShowLibrary(false);
                            }}
                            className="p-3 bg-[#f5f5f0] rounded-full text-[#5A5A40] hover:bg-[#5A5A40] hover:text-white transition-all"
                          >
                            <Play size={18} />
                          </button>
                          <a 
                            href={v.url} 
                            download 
                            className="p-3 bg-[#f5f5f0] rounded-full text-[#5A5A40] hover:bg-[#5A5A40] hover:text-white transition-all"
                          >
                            <Download size={18} />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-6 py-12 border-t border-black/5 flex flex-col md:flex-row justify-between items-center gap-8 text-[#5A5A40]/40 font-sans text-sm">
        <div className="flex items-center gap-2">
          <Sparkles size={16} />
          <span>SoulStream AI &copy; 2026</span>
        </div>
        <div className="flex gap-8">
          <a href="#" className="hover:text-[#5A5A40] transition-colors">Privacy</a>
          <a href="#" className="hover:text-[#5A5A40] transition-colors">Terms</a>
          <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="hover:text-[#5A5A40] transition-colors">Billing Info</a>
        </div>
        <div className="flex items-center gap-4">
          <span className="italic">Crafted for creators</span>
        </div>
      </footer>
    </div>
  );
}
