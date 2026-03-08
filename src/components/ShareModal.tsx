import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Youtube, 
  Instagram, 
  Copy, 
  Check, 
  Sparkles, 
  Share2, 
  Download,
  ExternalLink,
  MessageSquare
} from 'lucide-react';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoUrl: string;
  script: {
    title: string;
    hook: string;
    content: string;
    cta: string;
  } | null;
  onDownload: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ 
  isOpen, 
  onClose, 
  videoUrl, 
  script,
  onDownload
}) => {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'share' | 'optimize'>('share');

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const socialPlatforms = [
    {
      name: 'YouTube Shorts',
      icon: Youtube,
      color: 'bg-[#FF0000]',
      url: 'https://studio.youtube.com/',
      tip: 'Best for: Educational & Storytelling content. Use 3-5 hashtags in description.'
    },
    {
      name: 'Instagram Reels',
      icon: Instagram,
      color: 'bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7]',
      url: 'https://www.instagram.com/reels/',
      tip: 'Best for: Aesthetic & High-impact visuals. Use trending audio for 2x reach.'
    },
    {
      name: 'TikTok',
      icon: MessageSquare,
      color: 'bg-black',
      url: 'https://www.tiktok.com/upload',
      tip: 'Best for: Raw & Authentic content. The first 3 seconds are critical.'
    }
  ];

  const optimizationTips = [
    { title: 'The Hook', content: script?.hook || 'Start with a strong visual statement.' },
    { title: 'Caption Idea', content: `${script?.title || 'Manifestation'}\n\n${script?.content?.substring(0, 100)}...\n\n#AI #Manifestation #Spirituality #DigitalLegacy` },
    { title: 'Best Time to Post', content: 'Weekdays: 9 AM - 11 AM EST | Weekends: 7 PM - 9 PM EST' }
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-xl z-[300] flex items-center justify-center p-6"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="bg-[#f5f5f0] w-full max-w-2xl rounded-[40px] overflow-hidden flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="p-8 border-b border-black/5 flex justify-between items-center bg-white">
              <div>
                <h2 className="text-3xl font-light">Share & Optimize</h2>
                <p className="text-[#5A5A40]/40 font-sans text-xs uppercase tracking-widest font-bold mt-1">Ready for the world</p>
              </div>
              <button 
                onClick={onClose}
                className="p-3 bg-[#f5f5f0] rounded-full text-[#5A5A40]/40 hover:text-[#5A5A40] transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex bg-white border-b border-black/5">
              <button 
                onClick={() => setActiveTab('share')}
                className={`flex-1 py-4 font-sans text-xs uppercase tracking-widest font-bold transition-all ${activeTab === 'share' ? 'text-[#5A5A40] border-b-2 border-[#5A5A40]' : 'text-[#5A5A40]/30'}`}
              >
                Direct Share
              </button>
              <button 
                onClick={() => setActiveTab('optimize')}
                className={`flex-1 py-4 font-sans text-xs uppercase tracking-widest font-bold transition-all ${activeTab === 'optimize' ? 'text-[#5A5A40] border-b-2 border-[#5A5A40]' : 'text-[#5A5A40]/30'}`}
              >
                Social Optimization
              </button>
            </div>

            <div className="p-8 space-y-8 overflow-y-auto max-h-[60vh]">
              {activeTab === 'share' ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {socialPlatforms.map((platform) => (
                      <a
                        key={platform.name}
                        href={platform.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex flex-col items-center p-6 bg-white rounded-3xl border border-black/5 hover:border-[#5A5A40]/20 transition-all group"
                      >
                        <div className={`w-12 h-12 ${platform.color} text-white rounded-2xl flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform`}>
                          <platform.icon size={24} />
                        </div>
                        <span className="font-sans font-bold text-xs uppercase tracking-widest text-[#5A5A40]">{platform.name}</span>
                        <p className="text-[10px] text-[#5A5A40]/40 text-center mt-4 leading-relaxed">{platform.tip}</p>
                      </a>
                    ))}
                  </div>

                  <div className="bg-white p-6 rounded-3xl border border-black/5 space-y-4">
                    <h3 className="text-sm font-sans font-bold uppercase tracking-widest text-[#5A5A40]/60">Quick Actions</h3>
                    <div className="flex flex-wrap gap-3">
                      <button 
                        onClick={onDownload}
                        className="flex items-center gap-2 px-6 py-3 bg-[#5A5A40] text-white rounded-full font-sans text-xs font-bold uppercase tracking-widest hover:scale-105 transition-all shadow-lg"
                      >
                        <Download size={14} /> Download MP4
                      </button>
                      <button 
                        onClick={() => copyToClipboard(videoUrl)}
                        className="flex items-center gap-2 px-6 py-3 bg-white border border-black/5 text-[#5A5A40] rounded-full font-sans text-xs font-bold uppercase tracking-widest hover:bg-black/5 transition-all"
                      >
                        {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />} 
                        {copied ? 'Copied!' : 'Copy Video Link'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="bg-white p-8 rounded-[32px] border border-black/5 space-y-6">
                    <div className="flex items-center gap-3 text-[#5A5A40]">
                      <Sparkles size={20} />
                      <h3 className="text-xl font-light">Manifestation Strategy</h3>
                    </div>
                    
                    <div className="space-y-6">
                      {optimizationTips.map((tip, i) => (
                        <div key={i} className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest font-sans font-bold text-[#5A5A40]/40">{tip.title}</label>
                          <div className="p-4 bg-[#f5f5f0] rounded-2xl relative group">
                            <p className="text-sm font-sans text-[#5A5A40] leading-relaxed whitespace-pre-wrap">{tip.content}</p>
                            <button 
                              onClick={() => copyToClipboard(tip.content)}
                              className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 p-2 bg-white rounded-lg shadow-sm text-[#5A5A40]/40 hover:text-[#5A5A40] transition-all"
                            >
                              <Copy size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-6 bg-[#5A5A40]/5 rounded-3xl border border-[#5A5A40]/10">
                    <div className="w-10 h-10 bg-[#5A5A40] text-white rounded-full flex items-center justify-center flex-shrink-0">
                      <Share2 size={18} />
                    </div>
                    <p className="text-xs font-sans text-[#5A5A40]/60 leading-relaxed">
                      Pro Tip: Post this video as a **Short** and a **Reel** simultaneously. Use the generated caption above to maximize engagement.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="p-8 bg-white border-t border-black/5 flex justify-center">
              <p className="text-[10px] uppercase tracking-[0.3em] text-[#5A5A40]/30 font-sans font-bold">SoulStream AI • Manifesting Excellence</p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
