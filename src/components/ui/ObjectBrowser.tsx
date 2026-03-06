import { useState } from 'react'
import { useAppStore } from '../../store'
import { DWARF_PLANETS, ASTEROIDS, SPACECRAFT, HISTORICAL_COMETS, MOONS } from '../../utils/extendedBodies'

interface CategoryProps {
    title: string
    items: string[]
    expanded: boolean
    onToggle: () => void
    onSelect: (name: string) => void
    selectedObject: string | null
}

function Category({ title, items, expanded, onToggle, onSelect, selectedObject }: CategoryProps) {
    if (items.length === 0) return null

    return (
        <div className="border-b border-[var(--color-border)] last:border-b-0">
            <button
                onClick={onToggle}
                className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-[rgba(255,255,255,0.02)] transition-colors cursor-pointer group"
            >
                <span className="mono text-[10px] text-[var(--color-text-2)] group-hover:text-[var(--color-accent)] transition-colors tracking-widest uppercase">
                    {title} <span className="text-[var(--color-text-3)] text-[8px]">[{items.length}]</span>
                </span>
                <span className="mono text-[10px] text-[var(--color-text-3)]">
                    {expanded ? '-' : '+'}
                </span>
            </button>

            {expanded && (
                <div className="p-2 pt-0 flex flex-wrap gap-1.5 bg-[rgba(0,0,0,0.2)]">
                    {items.map((name) => {
                        const isSelected = selectedObject === name
                        return (
                            <button
                                key={name}
                                onClick={() => onSelect(name)}
                                className={`px-2 py-1 mono text-[9px] transition-colors cursor-pointer tracking-wider border ${isSelected
                                    ? 'text-[var(--color-accent)] border-[var(--color-border-active)] bg-[rgba(69,162,158,0.1)]'
                                    : 'text-[var(--color-text-3)] hover:text-[var(--color-text-2)] border-[var(--color-border)] hover:border-[var(--color-text-3)] bg-[rgba(6,7,10,0.5)]'
                                    }`}
                            >
                                {name === '3I/ATLAS' ? '3I' : name.length > 15 ? name.slice(0, 15) + '...' : name}
                            </button>
                        )
                    })}
                </div>
            )}
        </div>
    )
}

export function ObjectBrowser() {
    const [expanded, setExpanded] = useState(true)
    const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({
        'Planetary Bodies': true,
        'Dwarf Planets': false,
        'Moons': false,
        'Active Spacecraft': false,
        'Comets': true,
    })

    const selectedObject = useAppStore((s) => s.selectedObject)
    const setSelectedObject = useAppStore((s) => s.setSelectedObject)
    const setFlyToObject = useAppStore((s) => s.setFlyToObject)
    const dynamicNeos = useAppStore((s) => s.dynamicNeos)
    const cameraMode = useAppStore((s) => s.cameraMode)
    const setCameraMode = useAppStore((s) => s.setCameraMode)

    const toggleCategory = (cat: string) => {
        setOpenCategories(prev => ({ ...prev, [cat]: !prev[cat] }))
    }

    const handleSelect = (name: string) => {
        setSelectedObject(name)
        setFlyToObject(name)
    }

    // Pre-defined categories
    const planets = ['Sun', 'Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto']
    const dwarfPlanets = DWARF_PLANETS.map(p => p.name)
    const activeMoons = MOONS.map(m => m.name)
    const spacecraft = SPACECRAFT.map(s => s.name)
    const famousAsteroids = ASTEROIDS.map(a => a.name)
    const comets = ['3I/ATLAS', 'C/2026 A1', ...HISTORICAL_COMETS.map(c => c.name)]
    const neos = [...famousAsteroids, ...dynamicNeos.map(n => n.name)]
    const impactEvents = Array.from({ length: 15 }, (_, i) => `Fireball Impact ${i + 1}`)

    return (
        <div className="anim-fade w-full flex flex-col items-end">
            {!expanded ? (
                <button
                    onClick={() => setExpanded(true)}
                    className="panel px-2 py-1 mono text-[10px] text-[var(--color-text-3)] hover:text-[var(--color-accent)] transition-colors cursor-pointer tracking-wider"
                >
                    [ OBJECT BROWSER ]
                </button>
            ) : (
                <div className="panel p-0 w-56 max-h-[50vh] flex flex-col">
                    <div className="relative flex flex-col h-full max-h-[50vh]">
                        <div className="hud-corner-tl" />
                        <div className="hud-corner-tr" />
                        <div className="hud-corner-bl" />
                        <div className="hud-corner-br" />

                        <div className="flex items-center justify-between px-3 py-2 border-b border-[var(--color-border)] shrink-0 bg-[rgba(6,7,10,0.8)] backdrop-blur">
                            <span className="mono text-[9px] text-[var(--color-text-3)] tracking-wider">OBJECT BROWSER</span>
                            <div className="flex items-center gap-3">
                                {cameraMode === 'follow' && (
                                    <button
                                        onClick={() => { setCameraMode('free'); useAppStore.getState().setFlyToObject(null) }}
                                        className="mono text-[9px] text-[var(--color-orange-dim)] hover:text-[var(--color-orange)] tracking-wider cursor-pointer transition-colors"
                                    >
                                        FREE CAM
                                    </button>
                                )}
                                <button
                                    onClick={() => setExpanded(false)}
                                    className="text-[var(--color-text-3)] hover:text-[var(--color-accent)] mono text-[10px] cursor-pointer w-5 h-5 flex items-center justify-center"
                                >
                                    x
                                </button>
                            </div>
                        </div>

                        {/* Scrollable Accordion Wrapper */}
                        <div className="overflow-y-auto w-full custom-scrollbar">
                            <Category
                                title="Planetary Bodies"
                                items={planets}
                                expanded={openCategories['Planetary Bodies'] ?? false}
                                onToggle={() => toggleCategory('Planetary Bodies')}
                                onSelect={handleSelect}
                                selectedObject={selectedObject}
                            />
                            <Category
                                title="Dwarf Planets"
                                items={dwarfPlanets}
                                expanded={openCategories['Dwarf Planets'] ?? false}
                                onToggle={() => toggleCategory('Dwarf Planets')}
                                onSelect={handleSelect}
                                selectedObject={selectedObject}
                            />
                            <Category
                                title="Moons"
                                items={activeMoons}
                                expanded={openCategories['Moons'] ?? false}
                                onToggle={() => toggleCategory('Moons')}
                                onSelect={handleSelect}
                                selectedObject={selectedObject}
                            />
                            <Category
                                title="Active Spacecraft"
                                items={spacecraft}
                                expanded={openCategories['Active Spacecraft'] ?? false}
                                onToggle={() => toggleCategory('Active Spacecraft')}
                                onSelect={handleSelect}
                                selectedObject={selectedObject}
                            />
                            <Category
                                title="Comets / KBOs"
                                items={comets}
                                expanded={openCategories['Comets'] ?? false}
                                onToggle={() => toggleCategory('Comets')}
                                onSelect={handleSelect}
                                selectedObject={selectedObject}
                            />
                            <Category
                                title="Near-Earth Objects"
                                items={neos}
                                expanded={openCategories['Near-Earth Objects'] ?? false}
                                onToggle={() => toggleCategory('Near-Earth Objects')}
                                onSelect={handleSelect}
                                selectedObject={selectedObject}
                            />
                            <Category
                                title="Recent Fireball Impacts"
                                items={impactEvents}
                                expanded={openCategories['Recent Fireball Impacts'] ?? false}
                                onToggle={() => toggleCategory('Recent Fireball Impacts')}
                                onSelect={handleSelect}
                                selectedObject={selectedObject}
                            />
                        </div>

                    </div>
                </div>
            )}
        </div>
    )
}
