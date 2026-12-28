import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Layers,
  ShieldCheck,
  Database,
  GitBranch,
  Cpu,
  CheckCircle2,
} from 'lucide-react';

interface AboutPageProps {
  onNavigate: (path: '/' | '/about' | '/workspace') => void;
}

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Smart PDF Parsing',
    detail:
      'PyMuPDF extracts text 10x faster than PyPDF and flags image-only pages (< 50 characters) before wasting LLM tokens.',
  },
  {
    step: '02',
    title: 'Semantic Clause Chunking',
    detail:
      'Regex boundaries split by Article, Section, and Clause so headings, limits, and penalties stay together.',
  },
  {
    step: '03',
    title: 'Qdrant + FlashRank Reranking',
    detail:
      'BGE-small 384-d vectors retrieve Top-25 candidates filtered by doc_id, then TinyBERT reranks to Top-5 on CPU in under 18ms.',
  },
  {
    step: '04',
    title: 'LangGraph Audit & Rulebase',
    detail:
      'A StateGraph agent checks clauses against 15 predatory rules, maps Indian Contract Act 1872 sections, and drafts counter-terms.',
  },
  {
    step: '05',
    title: 'Self-Reflection Citation Check',
    detail:
      'Every quote is matched against the source PDF page using Levenshtein similarity (>= 0.95) with up to 2 retries.',
  },
];

const BENCHMARKS = [
  { metric: 'Faithfulness', score: '0.957', gate: 'Passed' },
  { metric: 'Context Precision', score: '1.000', gate: 'Passed' },
  { metric: 'Context Recall', score: '1.000', gate: 'Passed' },
  { metric: 'Verbatim Citation Precision', score: '1.000', gate: 'Passed' },
];

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#0A0D0C] text-[#f4f4f5] bg-blueprint-grid">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-16">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-4"
        >
          <span className="inline-flex items-center space-x-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-mono text-emerald-300">
            <Layers className="h-3.5 w-3.5 text-emerald-400" />
            <span>System Architecture &amp; Verification</span>
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Built so freelancers and teams never sign blind
          </h1>
          <p className="text-base text-zinc-400 leading-relaxed max-w-3xl">
            Hiring legal counsel for every NDA, SaaS agreement, or freelance contract takes days and
            costs hundreds of dollars. ClauseGuard AI combines deterministic legal rules, hybrid
            vector search, and strict citation verification into a fast, transparent workflow.
          </p>
        </motion.div>

        {/* 5-Stage Pipeline */}
        <section className="space-y-6">
          <h2 className="text-xl font-bold text-white flex items-center space-x-2">
            <GitBranch className="h-5 w-5 text-emerald-400" />
            <span>5-Stage Audit Pipeline</span>
          </h2>
          <div className="relative space-y-3">
            <motion.div
              aria-hidden="true"
              initial={{ scaleY: 0 }}
              whileInView={{ scaleY: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: 'top' }}
              className="hidden sm:block absolute left-10 top-8 bottom-8 w-px bg-gradient-to-b from-emerald-400/50 via-emerald-400/20 to-transparent"
            />
            {PIPELINE_STEPS.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-30px' }}
                transition={{ duration: 0.3, delay: idx * 0.05 }}
                className="relative glass-panel rounded-xl p-5 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-[#111615] font-mono text-sm font-bold text-emerald-400 z-10">
                  {item.step}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                  <p className="text-sm text-zinc-400 mt-0.5 leading-relaxed">{item.detail}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Benchmarks & Stack Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              <h2 className="text-lg font-bold text-white">Ragas Evaluation (35 Contracts)</h2>
            </div>
            <div className="divide-y divide-white/[0.06]">
              {BENCHMARKS.map((b, idx) => (
                <div key={b.metric} className="py-3 space-y-1.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-300">{b.metric}</span>
                    <div className="flex items-center space-x-3">
                      <span className="font-mono font-bold text-emerald-400">{b.score}</span>
                      <span className="inline-flex items-center space-x-1 rounded bg-emerald-500/10 px-2 py-0.5 text-[11px] font-mono text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>{b.gate}</span>
                      </span>
                    </div>
                  </div>
                  <div className="h-1 w-full rounded-full bg-white/[0.05] overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.6, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                      style={{ width: `${parseFloat(b.score) * 100}%`, transformOrigin: 'left' }}
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500/80 to-teal-400/80"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center space-x-2">
              <Cpu className="h-5 w-5 text-emerald-400" />
              <h2 className="text-lg font-bold text-white">Resilient Stack &amp; Privacy</h2>
            </div>
            <ul className="space-y-3 text-sm text-zinc-400">
              <li className="flex items-start space-x-2.5">
                <Database className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-zinc-200">Supabase PostgreSQL + RLS:</strong> Row-Level
                  Security isolates every contract and chat history per user.
                </span>
              </li>
              <li className="flex items-start space-x-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-zinc-200">Multi-Provider LLM Cascade:</strong> Automatic
                  failover across Groq, Gemini, OpenRouter, and a deterministic rulebase.
                </span>
              </li>
              <li className="flex items-start space-x-2.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-zinc-200">Clause-Only Prompts:</strong> Only the top
                  reranked clauses are sent to LLMs—never the full raw PDF.
                </span>
              </li>
            </ul>
          </div>
        </section>

        {/* Bottom CTA */}
        <div className="glass-panel rounded-2xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-white">Ready to audit a contract?</h3>
            <p className="text-sm text-zinc-400 mt-1">
              Upload any PDF up to 25MB or test with our built-in sample agreement.
            </p>
          </div>
          <button
            onClick={() => onNavigate('/workspace')}
            className="inline-flex items-center space-x-2 rounded-xl bg-zinc-100 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-white shrink-0"
          >
            <span>Open Workspace</span>
            <ArrowRight className="h-4 w-4 text-emerald-600" />
          </button>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] bg-[#090a0c]">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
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
