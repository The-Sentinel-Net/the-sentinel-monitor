import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { useAppStore } from '../store'

// ─── Quality Tier Types ────────────────────────────────────────
export type QualityTier = 'high' | 'medium' | 'low'

export interface QualitySettings {
    tier: QualityTier
    dpr: [number, number]
    particleBudgetScale: number        // 1.0 = full, 0.5 = half, 0.2 = minimal
    postprocessing: 'full' | 'bloom-only' | 'none'
    shadowMapSize: number
    sphereSegments: number
    bloomIntensity: number
    starmapResolution: '8k' | '4k' | '2k'
    radarMaxTargets: number
    enableTrails: boolean
    msaaSamples: number
}

const QUALITY_PRESETS: Record<QualityTier, QualitySettings> = {
    high: {
        tier: 'high',
        dpr: [1, 2],
        particleBudgetScale: 1.0,
        postprocessing: 'full',
        shadowMapSize: 2048,
        sphereSegments: 64,
        bloomIntensity: 0.8,
        starmapResolution: '8k',
        radarMaxTargets: 150,
        enableTrails: true,
        msaaSamples: 2,
    },
    medium: {
        tier: 'medium',
        dpr: [1, 1.5],
        particleBudgetScale: 0.5,
        postprocessing: 'bloom-only',
        shadowMapSize: 1024,
        sphereSegments: 32,
        bloomIntensity: 0.5,
        starmapResolution: '4k',
        radarMaxTargets: 50,
        enableTrails: true,
        msaaSamples: 0,
    },
    low: {
        tier: 'low',
        dpr: [1, 1],
        particleBudgetScale: 0.2,
        postprocessing: 'none',
        shadowMapSize: 512,
        sphereSegments: 16,
        bloomIntensity: 0.3,
        starmapResolution: '2k',
        radarMaxTargets: 20,
        enableTrails: false,
        msaaSamples: 0,
    },
}

// ─── GPU Detection Logic ───────────────────────────────────────
function detectGPUTier(gl: WebGLRenderingContext | WebGL2RenderingContext): QualityTier {
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = debugExt
        ? gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL)
        : gl.getParameter(gl.RENDERER)
    const rendererLower = (renderer as string).toLowerCase()

    const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number

    // ── HIGH tier: dedicated GPUs, Apple Silicon, modern architectures ──
    const highTierPatterns = [
        'nvidia', 'geforce', 'rtx', 'gtx', 'quadro',
        'radeon rx', 'radeon pro',
        'apple m1', 'apple m2', 'apple m3', 'apple m4',
        'apple gpu',                  // Safari generic Metal label
        'arc a',                      // Intel Arc
    ]

    // ── LOW tier: ancient integrated GPUs, mobile, software renderers ──
    const lowTierPatterns = [
        'intel hd graphics',
        'intel uhd 6',                // UHD 600/610/620/630
        'mesa',                       // Linux software render
        'swiftshader',                // Chrome software fallback
        'llvmpipe',
        'microsoft basic',
        'adreno 5',                   // Old mobile
        'mali-g5',                    // Old mobile
        'powervr',
    ]

    for (const pat of highTierPatterns) {
        if (rendererLower.includes(pat)) return 'high'
    }

    for (const pat of lowTierPatterns) {
        if (rendererLower.includes(pat)) return 'low'
    }

    // Texture size heuristic fallback
    if (maxTextureSize >= 16384) return 'high'
    if (maxTextureSize <= 4096) return 'low'

    return 'medium'
}

// ─── FPS Monitor (auto-downgrade) ──────────────────────────────
const FPS_SAMPLE_WINDOW = 60    // frames to average
const FPS_LOW_THRESHOLD = 30    // below this triggers downgrade
const FPS_LOW_DURATION_MS = 3000 // must be sustained this long

// ─── Hook ──────────────────────────────────────────────────────
export function usePerformanceTier() {
    const { gl } = useThree()
    const hasInitialized = useRef(false)

    useEffect(() => {
        if (hasInitialized.current) return
        hasInitialized.current = true

        const userOverride = useAppStore.getState().qualityTierOverride
        if (userOverride) {
            // User already set a manual override — respect it
            useAppStore.getState().setQualitySettings(QUALITY_PRESETS[userOverride])
            return
        }

        const detectedTier = detectGPUTier(gl.getContext() as WebGLRenderingContext)
        useAppStore.getState().setQualitySettings(QUALITY_PRESETS[detectedTier])

        if (import.meta.env.DEV) {
            const debugExt = (gl.getContext() as WebGLRenderingContext).getExtension('WEBGL_debug_renderer_info')
            if (debugExt) {
                // Keep the extension call just in case it initializes something, but don't bind it.
                ; (gl.getContext() as WebGLRenderingContext).getParameter(debugExt.UNMASKED_RENDERER_WEBGL)
            }
        }
    }, [gl])
}

/**
 * FPS auto-downgrade monitor. Call once from App-level useFrame.
 * Returns current FPS for optional display.
 */
export function useFpsMonitor() {
    const frameTimes = useRef<number[]>([])
    const lowSince = useRef<number | null>(null)

    const tick = () => {
        const now = performance.now()
        frameTimes.current.push(now)

        // Keep only last N frames
        if (frameTimes.current.length > FPS_SAMPLE_WINDOW) {
            frameTimes.current.shift()
        }

        if (frameTimes.current.length < 10) return

        const elapsed = now - frameTimes.current[0]
        const avgFps = (frameTimes.current.length / elapsed) * 1000

        if (avgFps < FPS_LOW_THRESHOLD) {
            if (!lowSince.current) {
                lowSince.current = now
            } else if (now - lowSince.current > FPS_LOW_DURATION_MS) {
                // Sustained low FPS — downgrade
                const current = useAppStore.getState().qualitySettings
                if (!current || current.tier === 'low') return // can't go lower

                const nextTier: QualityTier = current.tier === 'high' ? 'medium' : 'low'
                useAppStore.getState().setQualitySettings(QUALITY_PRESETS[nextTier])
                lowSince.current = null
                frameTimes.current.length = 0

                if (import.meta.env.DEV) {
                    console.warn(`[Sentinel GPU] Auto-downgrade: ${current.tier} → ${nextTier} (avg ${avgFps.toFixed(0)} FPS)`)
                }
            }
        } else {
            lowSince.current = null
        }
    }

    return tick
}

export { QUALITY_PRESETS }
