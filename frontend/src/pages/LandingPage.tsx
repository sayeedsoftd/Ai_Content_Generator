import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Wand2, Zap, ShieldCheck, CheckCircle2, ArrowRight, Layers, Database, Cpu } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col relative overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] bg-gradient-to-b from-indigo-600/20 via-purple-600/10 to-transparent blur-[120px] pointer-events-none -z-10" />

      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-20 pb-24 md:pt-32 md:pb-36 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-semibold text-indigo-300 mb-8 backdrop-blur-md">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Powered by Google Gemini AI & FastAPI Architecture</span>
        </div>

        <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-white leading-tight md:leading-[1.15] mb-6">
          Generate Premium Content <br />
          <span className="gradient-text">10x Faster with Gemini AI</span>
        </h1>

        <p className="text-base sm:text-lg md:text-xl text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed font-normal">
          An enterprise-grade SaaS platform built with React, FastAPI, and MySQL. Effortlessly craft high-converting blogs, social campaigns, ads, and emails.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button
            size="lg"
            variant="primary"
            onClick={() => navigate('/register')}
            rightIcon={<ArrowRight className="w-5 h-5" />}
          >
            Start Generating for Free
          </Button>
          <Button
            size="lg"
            variant="secondary"
            onClick={() => navigate('/login')}
          >
            Sign In to Dashboard
          </Button>
        </div>

        {/* Tech Stack Pills */}
        <div className="mt-16 pt-10 border-t border-white/10 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/5">
            <Cpu className="w-4 h-4 text-indigo-400" />
            <span>FastAPI + Python</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/5">
            <Sparkles className="w-4 h-4 text-pink-400" />
            <span>Google Gemini AI</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/5">
            <Layers className="w-4 h-4 text-cyan-400" />
            <span>React + Vite + Tailwind</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/5">
            <Database className="w-4 h-4 text-emerald-400" />
            <span>MySQL + SQLAlchemy</span>
          </div>
        </div>
      </section>

      {/* Feature Section */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <Badge variant="purple" size="md" className="mb-3">
            Enterprise Architecture
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Designed for Speed, Security & Scale
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <Card className="p-8">
            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-6">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Zero Client Secret Exposure</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Gemini API keys and credentials are kept strictly isolated on the backend server. Requests are securely verified with JWT authentication.
            </p>
          </Card>

          <Card className="p-8">
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-6">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Pre-Engineered Prompts</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Curated content templates for LinkedIn posts, blogs, Google/Meta ads, newsletters, and SEO meta tags with customizable voice tones.
            </p>
          </Card>

          <Card className="p-8">
            <div className="w-12 h-12 rounded-xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center text-pink-400 mb-6">
              <Database className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">MySQL History & Credits</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Every generation is indexed and persisted in MySQL with word counts, timestamps, and favorite filters, backed by a SaaS credit debit system.
            </p>
          </Card>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <Badge variant="indigo" size="md" className="mb-3">
            Transparent Pricing
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Plans for Creators & Teams
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card className="p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-lg font-bold text-white">Free Starter</span>
                <Badge variant="emerald">Instant Access</Badge>
              </div>
              <div className="text-3xl font-extrabold text-white mb-4">$0 <span className="text-sm font-normal text-slate-400">/ forever</span></div>
              <p className="text-xs text-slate-400 mb-6">Perfect for testing and personal projects.</p>
              <ul className="space-y-3 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>50 Free AI Generation Credits</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Access to all standard templates</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Content history & Markdown export</span>
                </li>
              </ul>
            </div>
            <Button variant="secondary" className="w-full mt-8" onClick={() => navigate('/register')}>
              Get Started
            </Button>
          </Card>

          <Card glow className="p-8 flex flex-col justify-between border-indigo-500/40">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-lg font-bold text-white">Pro Creator</span>
                <Badge variant="purple">Most Popular</Badge>
              </div>
              <div className="text-3xl font-extrabold text-white mb-4">$19 <span className="text-sm font-normal text-slate-400">/ month</span></div>
              <p className="text-xs text-slate-400 mb-6">For professional content creators & agencies.</p>
              <ul className="space-y-3 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-indigo-400" />
                  <span>Unlimited AI Generations</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-indigo-400" />
                  <span>Custom brand voice & tone tuning</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-indigo-400" />
                  <span>Priority Gemini 1.5 Pro processing</span>
                </li>
              </ul>
            </div>
            <Button variant="primary" className="w-full mt-8" onClick={() => navigate('/register')}>
              Upgrade to Pro
            </Button>
          </Card>
        </div>
      </section>

      <Footer />
    </div>
  );
};
