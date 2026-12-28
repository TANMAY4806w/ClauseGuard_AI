import React from 'react';
import { motion } from 'motion/react';
import {
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Scale,
  Mic,
  Lock,
  FileSearch,
  Sparkles,
  Zap,
} from 'lucide-react';

interface HomePageProps {
  onNavigate: (path: '/' | '/about' | '/workspace') => void;
}

const METRICS = [
  { value: '95.7%', label: 'Ragas Faithfulness', sub: '35-contract golden suite' },
  { value: '1.00', label: 'Citation Precision', sub: 'Levenshtein >= 0.95 verified' },
  { value: '<18ms', label: 'FlashRank Rerank', sub: 'CPU cross-encoder pruning' },
  { value: '15', label: 'Predatory Rules', sub: 'Indian Contract Act 1872' },
];

const FEATURES = [
  {
    icon: FileSearch,
    title: 'Semantic Clause Chunking',
    desc: 'Splits PDFs by Article, Section, and Clause boundaries so penalties and conditions never get cut in half.',
  },
  {
    icon: Cpu,
    title: 'Qdrant + FlashRank (<18ms)',
    desc: 'Retrieves Top-25 dense vectors and reranks on CPU to Top-5, cutting LLM token usage by 70%.',
  },
  {
    icon: CheckCircle2,
    title: 'Zero Fake Citations',
    desc: 'LangGraph self-reflection checks every AI quote against the original PDF page text before you see it.',
  },
  {
    icon: Scale,
    title: 'Statutory Grounding',
    desc: 'Maps risky terms to Sections 27, 74, and 124 of the Indian Contract Act and drafts fair counter-terms.',
  },
  {
    icon: Mic,
    title: 'Live Voice Counsel',
    desc: 'Ask follow-up questions hands-free via real-time 16kHz PCM microphone streaming powered by AssemblyAI.',
  },
  {
    icon: Lock,
    title: 'Row-Level Privacy',
    desc: 'Supabase PostgreSQL RLS isolates every user vault, and SHA-256 caching deduplicates repeat uploads.',
  },
];

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#0A0D0C] text-[#f4f4f5] bg-blueprint-grid">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/[0.07]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-96 w-[46rem] rounded-full bg-emerald-500/10 blur-[120px]"
        />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 space-y-6"
            >
              <div className="inline-flex items-center space-x-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Autonomous Legal Contract Risk Intelligence</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight text-white leading-[1.08]">
                Spot hidden contract traps{' '}
                <span className="text-emerald-400">before you sign.</span>
              </h1>

              <p className="max-w-2xl text-base sm:text-lg text-zinc-400 leading-relaxed">
                Upload any PDF agreement and get an instant statutory audit grounded in the{' '}
                <span className="text-zinc-200 font-medium">Indian Contract Act, 1872</span>. Every
                risky clause is verified word-for-word against the source PDF with ready-to-send
                counter-terms.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <motion.button
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => onNavigate('/workspace')}
                  className="inline-flex items-center space-x-2 rounded-xl bg-zinc-100 px-5 py-3 text-sm font-semibold text-zinc-950 shadow-lg shadow-black/30 transition hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <span>Launch Audit Workspace</span>
                  <ArrowRight className="h-4 w-4 text-emerald-600" />
                </motion.button>

                <motion.button
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => onNavigate('/about')}
                  className="inline-flex items-center space-x-2 rounded-xl border border-emerald-500/25 bg-[#111615] px-5 py-3 text-sm font-medium text-zinc-200 transition hover:border-emerald-500/45 hover:bg-white/[0.04]"
                >
                  <span>How Architecture Works</span>
                </motion.button>
              </div>
            </motion.div>

            {/* Right Interactive Preview Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -3 }}
              transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5"
            >
              <div className="glass-panel rounded-2xl p-5 shadow-2xl space-y-4 border-emerald-500/20">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
                  <div className="flex items-center space-x-2 min-w-0">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-500" />
                    <span className="text-xs font-mono font-semibold text-zinc-300 truncate">
                      Master_Services_Agreement.pdf
                    </span>
                  </div>
                  <span className="rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] font-mono font-bold text-rose-400 whitespace-nowrap shrink-0">
                    CRITICAL · 78/100
                  </span>
                </div>

                <div className="rounded-xl border border-white/[0.06] bg-[#0A0D0C] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center space-x-1.5 text-xs font-semibold text-rose-300">
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                      <span>Uncapped Asymmetric Indemnity</span>
                    </span>
                    <span className="text-[10px] font-mono text-emerald-400 whitespace-nowrap shrink-0">
                      Page 4 · 100% Verified
                    </span>
                  </div>
                  <p className="text-xs font-mono text-zinc-400 italic leading-relaxed border-l-2 border-emerald-500/50 pl-3">
                    &ldquo;Contractor shall indemnify and hold harmless Client from any and all
                    claims, damages, and legal fees without limitation of liability...&rdquo;
                  </p>
                  <div className="pt-1 flex items-center justify-between text-[11px] text-zinc-400">
                    <span>Indian Contract Act §124</span>
                    <span className="text-emerald-400 font-medium">Counter-term ready</span>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] px-3.5 py-2.5 text-xs">
                  <span className="text-emerald-300 font-medium flex items-center space-x-1.5">
                    <Zap className="h-3.5 w-3.5" />
                    <span>Zero-Hallucination Citation Check Passed</span>
                  </span>
                  <span className="font-mono text-[11px] text-emerald-400">0.95+</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Metrics Strip */}
      <section className="border-b border-white/[0.06] bg-[#0A0D0C]/90">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {METRICS.map((m, idx) => (
              <motion.div
                key={m.label}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className="rounded-xl border border-white/[0.07] bg-[#111615] p-4"
              >
                <div className="text-2xl sm:text-3xl font-bold font-mono text-emerald-400">
                  {m.value}
                </div>
                <div className="mt-1 text-sm font-semibold text-zinc-100">{m.label}</div>
                <div className="text-xs text-zinc-500 mt-0.5">{m.sub}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Bento Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="max-w-2xl mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Engineered for legal accuracy, not guesswork
          </h2>
          <p className="mt-2 text-sm sm:text-base text-zinc-400">
            Every stage—from PDF parsing to citation verification—is deterministic, auditable, and
            built for high-stakes agreements.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className="glass-panel glass-panel-hover rounded-2xl p-6 space-y-3"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-white">{feat.title}</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">{feat.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] bg-[#090a0c]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex items-center space-x-2">
            <span className="font-semibold text-zinc-300">ClauseGuard AI</span>
            <span>·</span>
            <span>Autonomous Legal Contract Risk Intelligence</span>
          </div>
          <div className="flex items-center space-x-5">
            <button onClick={() => onNavigate('/')} className="hover:text-zinc-200 transition">
              Home
            </button>
            <button onClick={() => onNavigate('/about')} className="hover:text-zinc-200 transition">
              About
            </button>
            <button
              onClick={() => onNavigate('/workspace')}
              className="hover:text-zinc-200 transition"
            >
              Workspace
            </button>
            <a
              href="https://github.com/TANMAY4806w/ClauseGuard_AI"
              target="_blank"
              rel="noreferrer"
              className="hover:text-zinc-200 transition"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
