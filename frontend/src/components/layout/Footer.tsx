import React from 'react';
import { Sparkles, Code2, Heart } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full border-t border-white/10 glass-panel mt-auto py-12 relative z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-indigo-400" />
            </div>
            <div>
              <span className="font-bold text-white text-base">OmniGen AI</span>
              <p className="text-xs text-slate-400">Full-Stack AI Content Generator SaaS</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400">
            <span>FastAPI Backend</span>
            <span className="w-1 h-1 rounded-full bg-slate-600" />
            <span>React + Vite</span>
            <span className="w-1 h-1 rounded-full bg-slate-600" />
            <span>MySQL + SQLAlchemy</span>
            <span className="w-1 h-1 rounded-full bg-slate-600" />
            <span>Google Gemini AI</span>
          </div>

          <div className="text-xs text-slate-400 flex items-center gap-1">
            <span>Built with</span>
            <Heart className="w-3.5 h-3.5 text-pink-500 fill-pink-500" />
            <span>for Final Year & SaaS Portfolio</span>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-white/5 text-center text-xs text-slate-500">
          &copy; {new Date().getFullYear()} OmniGen AI. All rights reserved.
        </div>
      </div>
    </footer>
  );
};
