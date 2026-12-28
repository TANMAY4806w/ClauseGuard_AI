import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send,
  Mic,
  MicOff,
  Bot,
  User,
  Sparkles,
  Copy,
  Check,
  Scale,
} from 'lucide-react';
import { useLiveTranscription } from '../hooks/useLiveTranscription';
import { apiClient } from '../api/client';
import type { ChatMessage, ContractChatResponse } from '../types';

interface LegalCopilotProps {
  docId: string;
  contractName: string;
  initialContext?: string;
  externalTriggerMessage?: string | null;
  onClearTrigger?: () => void;
}

/**
 * Safely renders markdown bold (**text**), bullet points, and paragraphs
 * without pulling in heavy external dependencies.
 */
function renderMarkdownContent(text: string) {
  const paragraphs = text.split('\n\n');
  return paragraphs.map((para, pIdx) => {
    const lines = para.split('\n');
    return (
      <div key={pIdx} className="mb-2.5 last:mb-0 space-y-1">
        {lines.map((line, lIdx) => {
          const trimmed = line.trim();
          const isHeading = /^#{1,3}\s+/.test(trimmed);
          const isBullet = trimmed.startsWith('- ') || trimmed.startsWith('• ') || trimmed.startsWith('* ');
          const cleanLine = isHeading
            ? trimmed.replace(/^#{1,3}\s+/, '')
            : isBullet
            ? trimmed.replace(/^[-•*]\s+/, '')
            : line;

          // Split by **bold** regex
          const parts = cleanLine.split(/(\*\*[^*]+\*\*)/g);
          const renderedParts = parts.map((part, i) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return (
                <strong key={i} className="font-bold text-emerald-200">
                  {part.slice(2, -2)}
                </strong>
              );
            }
            return part;
          });

          if (isHeading) {
            return (
              <div key={lIdx} className="pt-1 font-bold text-white text-xs sm:text-[13px]">
                {renderedParts}
              </div>
            );
          }

          if (isBullet) {
            return (
              <div key={lIdx} className="flex items-start space-x-1.5 ml-1 text-xs sm:text-[13px]">
                <span className="text-emerald-400 select-none shrink-0">•</span>
                <span className="leading-relaxed">{renderedParts}</span>
              </div>
            );
          }

          return (
            <div key={lIdx} className="leading-relaxed text-xs sm:text-[13px]">
              {renderedParts}
            </div>
          );
        })}
      </div>
    );
  });
}

export const LegalCopilot: React.FC<LegalCopilotProps> = ({
  docId,
  contractName,
  initialContext,
  externalTriggerMessage,
  onClearTrigger,
}) => {
  const getInitialWelcome = useCallback(
    (name: string) => [
      {
        role: 'assistant' as const,
        content: `Hello. I am your Legal Counsel Copilot for **${name}**.\n\nI have evaluated the agreement against the **Indian Contract Act, 1872** and standard corporate risk thresholds. Ask me how to negotiate high-risk terms, draft polite pushback emails, or request counter-proposals.`,
      },
    ],
    []
  );

  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    getInitialWelcome(contractName)
  );
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [followups, setFollowups] = useState<string[]>([
    'Draft a polite pushback email for the client',
    'Is the non-compete enforceable under Section 27?',
    'What compromise can I propose for uncapped indemnity?',
  ]);
  const [referencedSections, setReferencedSections] = useState<string[]>([]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const baseInputRef = useRef('');

  // Load persistent chat history when switching active documents
  useEffect(() => {
    let isCancelled = false;

    const loadHistory = async () => {
      if (!docId || docId === 'general_counsel') {
        setMessages(getInitialWelcome(contractName));
        return;
      }
      try {
        const res = await apiClient.getChatHistory(docId);
        if (!isCancelled) {
          if (res.messages && res.messages.length > 0) {
            setMessages(res.messages);
          } else {
            setMessages(getInitialWelcome(contractName));
          }
        }
      } catch {
        if (!isCancelled) {
          setMessages(getInitialWelcome(contractName));
        }
      }
    };

    loadHistory();
    return () => {
      isCancelled = true;
    };
  }, [docId, contractName, getInitialWelcome]);

  // Live WebSocket Audio Transcription Hook
  const {
    isRecording,
    isConnecting,
    partialTranscript,
    audioLevel,
    startRecording,
    stopRecording,
    resetTranscript,
  } = useLiveTranscription({
    onPartialUpdate: (partial) => {
      const base = baseInputRef.current.trim();
      setInputText(base ? `${base} ${partial}` : partial);
    },
    onTranscriptUpdate: (fullText) => {
      const base = baseInputRef.current.trim();
      const updated = base ? `${base} ${fullText}` : fullText;
      setInputText(updated);
      baseInputRef.current = updated;
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending, partialTranscript]);

  useEffect(() => {
    if (externalTriggerMessage) {
      handleSendMessage(externalTriggerMessage);
      onClearTrigger?.();
    }
  }, [externalTriggerMessage]);

  const handleSendMessage = async (textToSend?: string) => {
    const prompt = (textToSend || inputText).trim();
    if (!prompt || isSending) return;

    if (isRecording) {
      stopRecording();
    }

    const newHistory: ChatMessage[] = [...messages, { role: 'user', content: prompt }];
    setMessages(newHistory);
    setInputText('');
    resetTranscript();
    setIsSending(true);

    try {
      const response: ContractChatResponse = await apiClient.counselChat(docId, {
        message: prompt,
        history: newHistory.slice(-6),
        client_context: initialContext,
      });

      setMessages((prev) => [...prev, { role: 'assistant', content: response.reply }]);
      if (response.suggested_followups && response.suggested_followups.length > 0) {
        setFollowups(response.suggested_followups);
      }
      if (response.referenced_sections && response.referenced_sections.length > 0) {
        setReferencedSections(response.referenced_sections);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            'I encountered an error retrieving counsel guidance. Please ensure the backend microservice is operational.',
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const toggleVoiceRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      baseInputRef.current = inputText;
      resetTranscript();
      startRecording();
    }
  };

  const copyMessage = async (content: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIndex(idx);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#0A0D0C] select-none">
      {/* Console Header - matching exactly h-14 height of other columns */}
      <div className="h-14 shrink-0 flex items-center justify-between border-b border-white/[0.06] px-4 bg-[#0c0d10]">
        <div className="flex items-center space-x-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <Scale className="h-3.5 w-3.5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="font-bold text-white text-xs">Corporate Counsel Console</h3>
              <span className="inline-flex items-center space-x-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.2 text-[9px] font-mono text-emerald-400 font-bold">
                <span className="h-1 w-1 rounded-full bg-emerald-400" />
                <span>GROUNDED</span>
              </span>
            </div>
            <p className="text-[10px] text-zinc-500 font-mono">
              Indian Contract Act, 1872 • Strategic Redlines
            </p>
          </div>
        </div>
      </div>

      {/* Referenced Sections Header Bar */}
      {referencedSections.length > 0 && (
        <div className="px-4 py-2 bg-[#090a0d] border-b border-white/[0.04] flex items-center space-x-2 overflow-x-auto text-[10px] font-mono shrink-0">
          <span className="text-zinc-500 uppercase tracking-wider shrink-0 font-bold">
            Referenced Clauses:
          </span>
          {referencedSections.map((sec, i) => (
            <span
              key={i}
              className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-300 shrink-0 font-medium"
            >
              {sec}
            </span>
          ))}
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, index) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={index}
              className={`flex items-start space-x-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 mt-1">
                  <Bot className="h-3 w-3" />
                </div>
              )}

              <div
                className={`group relative max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs sm:text-[13px] ${
                  isUser
                    ? 'bg-[#1a1c24] border border-white/[0.1] text-zinc-100 rounded-tr-none'
                    : 'bg-[#121419] border border-white/[0.06] text-zinc-200 rounded-tl-none font-sans'
                }`}
              >
                <div>{renderMarkdownContent(msg.content)}</div>

                {/* Copy Button */}
                {!isUser && (
                  <button
                    onClick={() => copyMessage(msg.content, index)}
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition rounded p-1 bg-zinc-800/90 text-zinc-400 hover:text-white"
                    title="Copy advice / email draft to clipboard"
                  >
                    {copiedIndex === index ? (
                      <Check className="h-3 w-3 text-emerald-400" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </button>
                )}
              </div>

              {isUser && (
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/[0.1] bg-[#1a1c23] text-zinc-400 mt-1">
                  <User className="h-3 w-3" />
                </div>
              )}
            </div>
          );
        })}

        {/* AI Generating Indicator */}
        {isSending && (
          <div className="flex items-start space-x-2.5">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 mt-1">
              <Bot className="h-3 w-3" />
            </div>
            <div className="rounded-xl rounded-tl-none bg-[#121419] border border-white/[0.06] px-3.5 py-2 text-xs text-zinc-400 flex items-center space-x-2 font-mono">
              <Sparkles className="h-3 w-3 text-emerald-400 animate-spin" />
              <span>Analyzing Indian legal precedents & drafting response...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Follow-up Chips */}
      {followups.length > 0 && !isSending && (
        <div className="px-3.5 py-2 bg-[#090a0d] border-t border-white/[0.04] flex items-center space-x-1.5 overflow-x-auto text-[11px] font-mono shrink-0">
          <span className="text-zinc-500 uppercase tracking-widest text-[9px] font-bold shrink-0">
            Suggested:
          </span>
          {followups.map((item, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(item)}
              className="rounded border border-white/[0.08] bg-[#141b19] px-2.5 py-1 text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-200 transition shrink-0 whitespace-nowrap"
            >
              {item}
            </button>
          ))}
        </div>
      )}

      {/* Live Voice Recording Status Banner */}
      {isRecording && (
        <div className="px-4 py-2 bg-rose-500/[0.08] border-t border-rose-500/20 flex items-center justify-between text-xs text-rose-300 font-mono shrink-0">
          <div className="flex items-center space-x-2">
            <div className="flex items-end space-x-1 h-4">
              <span
                className="w-1 bg-rose-500 rounded-full transition-all duration-75"
                style={{ height: `${Math.max(3, Math.min(16, 3 + audioLevel * 0.4))}px` }}
              />
              <span
                className="w-1 bg-rose-500 rounded-full transition-all duration-75"
                style={{ height: `${Math.max(4, Math.min(16, 4 + audioLevel * 0.7))}px` }}
              />
              <span
                className="w-1 bg-rose-500 rounded-full transition-all duration-75"
                style={{ height: `${Math.max(5, Math.min(16, 5 + audioLevel * 0.9))}px` }}
              />
            </div>
            <span className="text-[11px] font-semibold truncate max-w-[240px]">
              {partialTranscript ? `"${partialTranscript}"` : 'Listening... Speak your legal query'}
            </span>
          </div>
          <span className="text-[9px] uppercase tracking-wider text-rose-400 font-bold shrink-0">
            {audioLevel > 5 ? 'AUDIO' : 'LIVE'}
          </span>
        </div>
      )}

      {/* Input Form - shrink-0 to prevent being clipped */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="p-3 border-t border-white/[0.08] bg-[#0c0d10] shrink-0"
      >
        <div className="flex items-center space-x-2">
          {/* Live Mic Button */}
          <button
            type="button"
            onClick={toggleVoiceRecording}
            disabled={isSending || isConnecting}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition ${
              isRecording
                ? 'border-rose-500 bg-rose-500 text-white shadow-sm shadow-rose-500/30'
                : 'border-white/[0.08] bg-[#141b19] text-zinc-400 hover:border-emerald-500/40 hover:text-white'
            }`}
            title={isRecording ? 'Stop Voice Recording' : 'Speak via AssemblyAI v3 WebSocket'}
          >
            {isRecording ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5 text-emerald-400" />}
          </button>

          {/* Text Input */}
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={
              isRecording
                ? 'Transcribing live voice...'
                : 'Ask counsel: "How should I push back on Section 14?"...'
            }
            disabled={isSending}
            className="flex-1 rounded-lg border border-white/[0.08] bg-[#0A0D0C] px-3.5 py-2 text-xs text-zinc-100 placeholder-zinc-600 focus:border-emerald-500/50 focus:outline-none focus:ring-1 focus:ring-emerald-500/30 font-sans"
          />

          {/* Send Button */}
          <button
            type="submit"
            disabled={!inputText.trim() || isSending}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-600 text-white shadow-sm transition hover:bg-emerald-500 disabled:opacity-30 disabled:cursor-not-allowed"
            title="Send Consultation Message"
          >
            {isSending ? (
              <span className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
