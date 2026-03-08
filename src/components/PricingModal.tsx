import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Check, Zap, Star, Crown } from 'lucide-react';

interface PricingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPlan: (amount: number, price: string) => void;
}

export const PricingModal: React.FC<PricingModalProps> = ({ isOpen, onClose, onSelectPlan }) => {
  const plans = [
    {
      name: 'Starter',
      credits: 20,
      price: '$9',
      icon: Zap,
      features: ['20 Cinematic Backgrounds', '720p Resolution', 'Social Sharing', 'Reels Optimized'],
      color: 'bg-blue-500'
    },
    {
      name: 'Pro',
      credits: 100,
      price: '$29',
      icon: Star,
      features: ['100 Cinematic Backgrounds', '1080p HQ Resolution', 'Priority Support', 'Advanced Optimization', 'YouTube Shorts Integration'],
      popular: true,
      color: 'bg-[#5A5A40]'
    },
    {
      name: 'Elite',
      credits: 500,
      price: '$99',
      icon: Crown,
      features: ['500 High-quality videos', '4K Resolution (Coming Soon)', 'Dedicated Manager', 'Custom Visual Vibes', 'Early Access Features'],
      color: 'bg-purple-600'
    }
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-xl z-[400] flex items-center justify-center p-6"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="bg-[#f5f5f0] w-full max-w-5xl rounded-[40px] overflow-hidden flex flex-col shadow-2xl"
          >
            <div className="p-8 border-b border-black/5 flex justify-between items-center bg-white">
              <div>
                <h2 className="text-3xl font-light">Fuel Your <span className="italic">Manifestation</span></h2>
                <p className="text-[#5A5A40]/40 font-sans text-xs uppercase tracking-widest font-bold mt-1">Choose your credit package</p>
              </div>
              <button 
                onClick={onClose}
                className="p-3 bg-[#f5f5f0] rounded-full text-[#5A5A40]/40 hover:text-[#5A5A40] transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-8 grid md:grid-cols-3 gap-6 overflow-y-auto max-h-[70vh]">
              {plans.map((plan) => (
                <div 
                  key={plan.name}
                  className={`relative bg-white p-8 rounded-[32px] border ${plan.popular ? 'border-[#5A5A40] ring-4 ring-[#5A5A40]/5' : 'border-black/5'} flex flex-col`}
                >
                  {plan.popular && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#5A5A40] text-white px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest">
                      Most Popular
                    </div>
                  )}

                  <div className="flex items-center gap-4 mb-6">
                    <div className={`w-12 h-12 ${plan.color} text-white rounded-2xl flex items-center justify-center shadow-lg`}>
                      <plan.icon size={24} />
                    </div>
                    <div>
                      <h3 className="text-xl font-light">{plan.name}</h3>
                      <p className="text-[#5A5A40]/40 font-sans text-[10px] uppercase tracking-widest font-bold">{plan.credits} Credits</p>
                    </div>
                  </div>

                  <div className="mb-8">
                    <span className="text-4xl font-light">{plan.price}</span>
                    <span className="text-[#5A5A40]/40 font-sans text-sm ml-2">one-time</span>
                  </div>

                  <ul className="space-y-4 mb-8 flex-1">
                    {plan.features.map((feature, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm text-[#5A5A40]/70 font-sans">
                        <Check size={16} className="text-green-500 mt-0.5 flex-shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>

                  <button 
                    onClick={() => onSelectPlan(plan.credits, plan.price)}
                    className={`w-full py-4 rounded-full font-sans font-bold uppercase tracking-widest text-xs transition-all ${plan.popular ? 'bg-[#5A5A40] text-white hover:scale-[1.02] shadow-lg' : 'bg-[#f5f5f0] text-[#5A5A40] hover:bg-black/5'}`}
                  >
                    Get {plan.credits} Credits
                  </button>
                </div>
              ))}
            </div>

            <div className="p-8 bg-white border-t border-black/5 text-center">
              <p className="text-[10px] uppercase tracking-[0.3em] text-[#5A5A40]/30 font-sans font-bold">Secure checkout powered by SoulStream Pay</p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
