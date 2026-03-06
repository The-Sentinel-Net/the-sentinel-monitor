import React from 'react'

/* ── HUD Crosshair Markers ── */
export function HudCorners() {
    return (
        <>
            <div className="hud-corner-tl" />
            <div className="hud-corner-tr" />
            <div className="hud-corner-bl" />
            <div className="hud-corner-br" />
        </>
    )
}

/* ── Panel Header ── */
export function PanelHeader({ title, onClose }: { title: string; onClose: () => void }) {
    return (
        <div className="flex items-center justify-between mb-0.5">
            <span className="mono text-[10px] text-[var(--color-text-3)] tracking-wider">// {title.toUpperCase()}</span>
            <button onClick={onClose} className="text-[var(--color-text-3)] hover:text-[var(--color-accent)] mono text-[10px] cursor-pointer w-5 h-5 flex items-center justify-center transition-colors">x</button>
        </div>
    )
}

/* ── Section Label ── */
export function SectionLabel({ text }: { text: string }) {
    return (
        <div className="flex items-center gap-2.5 pt-2 pb-1">
            <div className="h-px flex-1 bg-[var(--color-border)]" />
            <span className="mono text-[9px] text-[var(--color-text-3)] tracking-wider">{text}</span>
            <div className="h-px flex-1 bg-[var(--color-border)]" />
        </div>
    )
}

/* ── Tag ── */
export function Tag({ text, accent }: { text: string; accent?: boolean }) {
    return (
        <span className={`mono text-[9px] tracking-wider px-2 py-1 border ${accent
            ? 'text-[var(--color-orange)] border-[var(--color-orange-dim)] drop-shadow-[0_0_4px_rgba(255,79,0,0.3)] bg-[var(--color-orange-bg)]'
            : 'text-[var(--color-accent)] border-[var(--color-accent-dim)] drop-shadow-[0_0_4px_rgba(69,162,158,0.3)] bg-[var(--color-accent-bg)]'
            }`}>
            {text}
        </span>
    )
}

/* ── Stat Box ── */
export function Stat({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
    return (
        <div className={`px-2.5 py-2 border transition-all ${accent ? 'border-[var(--color-border-active)] bg-[var(--color-accent-bg)]' : 'border-[var(--color-border)] hover:bg-[rgba(255,255,255,0.02)]'}`}>
            <div className="mono text-[9px] text-[var(--color-text-3)] tracking-wider mb-1">{label}</div>
            <div className={`mono text-[10px] font-bold drop-shadow-[0_0_4px_rgba(255,255,255,0.2)] ${accent ? 'text-[var(--color-accent)] drop-shadow-[0_0_4px_rgba(69,162,158,0.5)]' : 'text-[var(--color-text-1)]'}`}>{value}</div>
            {sub && <div className="mono text-[9px] text-[var(--color-text-3)] mt-1">{sub}</div>}
        </div>
    )
}

/* ── Data Row ── */
export function Row({ label, value, hint }: { label: string; value: string; hint?: string }) {
    return (
        <div className="flex justify-between items-start py-1.5 border-b border-[var(--color-border)] gap-3">
            <div className="min-w-0">
                <div className="text-[10px] text-[var(--color-text-3)]">{label}</div>
                {hint && <div className="mono text-[9px] text-[var(--color-text-3)] opacity-50 mt-0.5">{hint}</div>}
            </div>
            <div className="mono text-[10px] text-[var(--color-text-2)] text-right max-w-[50%] flex-shrink-0">{value}</div>
        </div>
    )
}

/* ── Callout Box ── */
export function Callout({ children, accent }: { children: React.ReactNode; accent?: 'teal' | 'orange' }) {
    const border = accent === 'orange' ? 'border-l-[var(--color-orange-dim)]' : 'border-l-[var(--color-accent-dim)]'
    return (
        <div className={`pl-3 pr-2 py-2 border-l ${border}`}>
            <p className="text-[10px] text-[var(--color-text-2)] leading-[1.6]">{children}</p>
        </div>
    )
}

/* ── Status Dot ── */
export function StatusDot({ status }: { status: string }) {
    const color = status === 'success' || status === 'online' ? 'bg-[var(--color-accent)]'
        : status === 'loading' ? 'bg-[var(--color-orange)] animate-pulse'
            : status === 'error' || status === 'offline' ? 'bg-[var(--color-orange)]'
                : 'bg-[var(--color-text-3)]'
    return <div className={`w-[4px] h-[4px] ${color}`} title={`Status: ${status}`} />
}

/* ── Comparison Row ── */
export function CompRow({ name, year, type, ecc, active }: { name: string; year: string; type: string; ecc: string; active?: boolean }) {
    return (
        <div className={`flex items-center justify-between px-2.5 py-2 border ${active ? 'border-[var(--color-border-active)]' : 'border-[var(--color-border)]'}`}>
            <div>
                <div className={`display text-[10px] font-medium ${active ? 'text-[var(--color-accent)]' : 'text-[var(--color-text-2)]'}`}>{name}</div>
                <div className="mono text-[9px] text-[var(--color-text-3)] mt-0.5">{type} // {year}</div>
            </div>
            <div className="mono text-[10px] text-[var(--color-text-3)]">e={ecc}</div>
        </div>
    )
}
