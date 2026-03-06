import { useState, useEffect } from 'react';
import { useSentinelData } from '../../hooks/useSentinelData';
import { PanelHeader, SectionLabel, HudCorners } from '../ui/SharedUI';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { useAppStore } from '../../store';

type Tab = 'briefing' | 'visuals' | 'audio';

export function SentinelPanel() {
    const { status, briefings, currentBriefing, loadBriefing, loading } = useSentinelData();
    const isOpen = useAppStore((s) => s.sentinelPanelOpen);
    const setIsOpen = useAppStore((s) => s.setSentinelPanelOpen);
    const selectedDate = useAppStore((s) => s.selectedBriefingDate);
    const [tab, setTab] = useState<Tab>('briefing');

    // Auto-load latest briefing or selected date
    useEffect(() => {
        if (!status.online) return;

        if (selectedDate) {
            loadBriefing(selectedDate);
        } else if (briefings.length > 0 && !currentBriefing) {
            // Fallback to latest if nothing selected
            loadBriefing(briefings[0]);
        }
    }, [status.online, briefings, selectedDate]);

    // if (!status.online) return null; // Removed to allow offline/fallback mode

    if (!isOpen) return null;

    return (
        <div className="fixed bottom-0 left-0 right-0 sm:bottom-auto sm:right-auto sm:top-[44px] sm:left-3 z-50 w-full sm:w-[320px] panel anim-up sm:anim-left max-h-[65vh] sm:max-h-[calc(100vh-200px)] flex flex-col shadow-2xl border border-[var(--color-border)] bg-[var(--color-bg-primary)]/95 backdrop-blur-md">
            <div className="relative flex flex-col h-full min-h-0">
                <HudCorners />

                {/* Header */}
                <div className="px-4 pt-4 pb-3 shrink-0">
                    <PanelHeader title="SENTINEL WATCH" onClose={() => setIsOpen(false)} />
                    <div className="flex items-center justify-between mt-2">
                        <div className="mono text-sm text-[var(--color-accent)] tracking-widest">
                            daily_briefing_{currentBriefing?.date.replace(/-/g, '') || 'LOADING'}
                        </div>
                        {status.online && <div className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent)] animate-pulse" />}
                    </div>

                    {/* Tabs */}
                    <div className="flex mt-3 border-b border-[var(--color-border)]">
                        {(['briefing', 'visuals', 'audio'] as const).map(t => (
                            <button
                                key={t}
                                onClick={() => setTab(t)}
                                className={`flex-1 pb-2 mono text-sm transition-all cursor-pointer tracking-widest uppercase border-b-2 ${tab === t ? 'border-[var(--color-accent)] text-[var(--color-text-1)]' : 'border-transparent text-[var(--color-text-3)] hover:text-[var(--color-text-2)]'
                                    }`}
                            >
                                {t}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Content Area - Scrollable */}
                <div className="px-4 py-4 overflow-y-auto flex-1 min-h-0 custom-scrollbar">
                    {loading && (
                        <div className="flex flex-col items-center justify-center h-40 space-y-2">
                            <div className="w-6 h-6 border-2 border-[var(--color-accent)] border-t-transparent rounded-full animate-spin" />
                            <div className="mono text-sm text-[var(--color-accent)] animate-pulse">DECRYPTING...</div>
                        </div>
                    )}

                    {!loading && currentBriefing && (
                        <>
                            {tab === 'briefing' && (
                                <div className="space-y-4 animate-in fade-in duration-500">
                                    <div className="prose prose-invert prose-p:text-base prose-p:leading-[1.7] prose-p:text-[var(--color-text-2)] prose-headings:text-base prose-headings:font-bold prose-headings:tracking-wide prose-headings:text-[var(--color-text-1)] prose-strong:text-[var(--color-accent)] prose-a:text-[var(--color-accent)] prose-li:text-base prose-ul:pl-4 prose-img:rounded-sm">
                                        <ReactMarkdown
                                            remarkPlugins={[remarkGfm]}
                                            components={{
                                                img: ({ node, ...props }) => (
                                                    <div className="my-6 group">
                                                        <div className="relative overflow-hidden border border-[var(--color-border)] rounded bg-black/40">
                                                            <img {...props} className="w-full h-auto opacity-80 group-hover:opacity-100 transition-opacity duration-500" />
                                                            <div className="absolute inset-0 ring-1 ring-inset ring-white/10" />
                                                        </div>
                                                        {props.alt && (
                                                            <div className="mt-2 flex items-center gap-2">
                                                                <div className="h-px bg-[var(--color-border)] flex-1" />
                                                                <span className="mono text-xs text-[var(--color-text-3)] tracking-wide uppercase">{props.alt}</span>
                                                                <div className="h-px bg-[var(--color-border)] flex-1" />
                                                            </div>
                                                        )}
                                                    </div>
                                                ),
                                                h1: ({ node, ...props }) => <h1 className="text-lg text-[var(--color-accent)] border-b border-[var(--color-accent)]/30 pb-2 mb-4 uppercase tracking-widest" {...props} />,
                                                h2: ({ node, ...props }) => <h2 className="text-base text-[var(--color-text-1)] mt-6 mb-3 uppercase tracking-wider flex items-center gap-2" {...props} >
                                                    <span className="w-1 h-3 bg-[var(--color-accent)] shrink-0" />
                                                    {props.children}
                                                </h2>,
                                                blockquote: ({ node, ...props }) => <blockquote className="border-l-2 border-[var(--color-accent)] pl-3 italic bg-[var(--color-accent)]/5 p-2 my-4 rounded-r" {...props} />
                                            }}
                                        >
                                            {currentBriefing.markdown}
                                        </ReactMarkdown>
                                    </div>
                                </div>
                            )}

                            {tab === 'visuals' && (
                                <div className="space-y-4 animate-in fade-in duration-500">
                                    <div className="flex items-center justify-between mb-2">
                                        <SectionLabel text="SATELLITE INTERCEPTS" />
                                        <span className="mono text-sm text-[var(--color-text-3)]">{currentBriefing.images.length} ASSETS</span>
                                    </div>
                                    <div className="grid grid-cols-1 gap-3">
                                        {currentBriefing.images.map((img, i) => (
                                            <div key={i} className="relative group border border-[var(--color-border)] bg-black/60 overflow-hidden cursor-pointer hover:border-[var(--color-accent)] transition-colors">
                                                <div className="aspect-video relative overflow-hidden">
                                                    <img src={img.url} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700" />
                                                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-60" />
                                                </div>
                                                <div className="p-2 flex items-center justify-between">
                                                    <div className="mono text-sm text-[var(--color-text-2)] group-hover:text-[var(--color-text-1)] truncate flex-1 mr-2">
                                                        {img.promptSlug.replace(/_/g, ' ').toUpperCase()}
                                                    </div>
                                                    <div className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent)]" />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {tab === 'audio' && (
                                <div className="space-y-4 animate-in fade-in duration-500">
                                    <div className="bg-[var(--color-bg-secondary)] border border-[var(--color-border)] p-4 rounded-sm">
                                        <div className="flex items-center justify-between mb-4">
                                            <div className="flex items-center gap-2">
                                                <div className="w-2 h-2 rounded-full bg-[var(--color-accent)] animate-pulse shadow-[0_0_8px_var(--color-accent)]" />
                                                <span className="mono text-sm text-[var(--color-accent)] tracking-widest">LIVE SIGNAL</span>
                                            </div>
                                            <span className="mono text-sm text-[var(--color-text-3)]">128 KBPS // ENCRYPTED</span>
                                        </div>

                                        {currentBriefing.audioUrl ? (
                                            <div className="space-y-3">
                                                <div className="h-12 w-full bg-black/30 rounded flex items-end gap-0.5 p-1 overflow-hidden opacity-50">
                                                    {/* Fake waveform visualization */}
                                                    {Array.from({ length: 40 }).map((_, i) => (
                                                        <div key={i} className="flex-1 bg-[var(--color-accent)]" style={{ height: `${Math.random() * 100}%`, opacity: Math.random() }} />
                                                    ))}
                                                </div>
                                                <audio controls src={currentBriefing.audioUrl} className="w-full h-8 opacity-80 hover:opacity-100 transition-opacity" />
                                            </div>
                                        ) : (
                                            <div className="text-center py-6 mono text-sm text-[var(--color-orange)]">
                                                SIGNAL LOST // NO DATA
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Footer Timeline */}
                <div className="shrink-0 bg-[var(--color-bg-secondary)] border-t border-[var(--color-border)] p-2">
                    <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                        {briefings.map(date => (
                            <button
                                key={date}
                                onClick={() => loadBriefing(date)}
                                className={`shrink-0 mono text-sm px-3 py-1.5 rounded-sm border transition-all ${currentBriefing?.date === date
                                    ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/10 text-[var(--color-accent)] font-bold'
                                    : 'border-[var(--color-border)] text-[var(--color-text-3)] hover:border-[var(--color-text-2)] hover:text-[var(--color-text-2)]'
                                    }`}
                            >
                                {date.slice(5)}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
