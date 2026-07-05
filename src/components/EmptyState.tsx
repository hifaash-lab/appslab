import React from 'react';
import { motion } from 'motion/react';
import { Sparkles, Compass, HelpCircle, Layers, Wrench, Link2, Box, Plus } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  category: 'super' | 'simple' | 'link' | 'other';
  onActionClick?: () => void;
  actionLabel?: string;
}

export default function EmptyState({ title, description, category, onActionClick, actionLabel }: EmptyStateProps) {
  // Theme styling based on app category
  const theme = {
    super: {
      accent: 'indigo',
      bgGradient: 'from-indigo-50/50 to-purple-50/30',
      iconBg: 'bg-indigo-100/80 text-indigo-600',
      border: 'border-indigo-100',
      glow: 'shadow-indigo-100',
      icon: Layers,
    },
    simple: {
      accent: 'emerald',
      bgGradient: 'from-emerald-50/50 to-teal-50/30',
      iconBg: 'bg-emerald-100/80 text-emerald-600',
      border: 'border-emerald-100',
      glow: 'shadow-emerald-100',
      icon: Wrench,
    },
    link: {
      accent: 'amber',
      bgGradient: 'from-amber-50/50 to-orange-50/30',
      iconBg: 'bg-amber-100/80 text-amber-600',
      border: 'border-amber-100',
      glow: 'shadow-amber-100',
      icon: Link2,
    },
    other: {
      accent: 'sky',
      bgGradient: 'from-sky-50/50 to-blue-50/30',
      iconBg: 'bg-sky-100/80 text-sky-600',
      border: 'border-sky-100',
      glow: 'shadow-sky-100',
      icon: Box,
    },
  }[category];

  const IconComponent = theme.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className={`relative w-full overflow-hidden rounded-2xl border border-dashed ${theme.border} bg-gradient-to-br ${theme.bgGradient} p-8 sm:p-12 text-center shadow-xs flex flex-col items-center justify-center`}
    >
      {/* Decorative background grid pattern */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none mix-blend-overlay bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:14px_24px]" />

      {/* Central Illustration Container */}
      <div className="relative mb-5 flex items-center justify-center">
        {/* Outer pulse effect */}
        <motion.div
          animate={{ scale: [1, 1.15, 1], opacity: [0.3, 0.15, 0.3] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          className={`absolute h-20 w-20 rounded-full bg-${theme.accent}-100/40 blur-md`}
        />
        
        {/* Floating background dots */}
        <motion.div
          animate={{ y: [-4, 4, -4], rotate: [0, 15, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-3 -left-4 text-indigo-300 opacity-60"
        >
          <Sparkles className="h-4 w-4" />
        </motion.div>
        
        <motion.div
          animate={{ y: [3, -3, 3], rotate: [0, -10, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
          className="absolute -bottom-2 -right-5 text-amber-300 opacity-60"
        >
          <Sparkles className="h-3 w-3" />
        </motion.div>

        {/* Central Card with Category Icon */}
        <motion.div
          animate={{ y: [-6, 6, -6] }}
          transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
          className={`relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl ${theme.iconBg} shadow-md ${theme.glow} border border-white`}
        >
          <IconComponent className="h-7 w-7 stroke-[2]" />
        </motion.div>
      </div>

      {/* Typography & Messages */}
      <h3 className="text-slate-800 font-black text-sm tracking-tight mb-1.5">
        {title}
      </h3>
      <p className="text-xs text-slate-400 font-bold max-w-sm leading-relaxed mb-6">
        {description}
      </p>

      {/* Optional Call to Action */}
      {onActionClick && actionLabel && (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onActionClick}
          className={`flex items-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-200 px-4 py-2 rounded-xl text-xs font-black shadow-xs cursor-pointer transition-all text-${theme.accent}-600 hover:text-${theme.accent}-700`}
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
          <span>{actionLabel}</span>
        </motion.button>
      )}
    </motion.div>
  );
}
