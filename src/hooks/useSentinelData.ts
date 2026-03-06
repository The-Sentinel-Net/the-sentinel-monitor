import { useState, useEffect } from 'react';

export interface Briefing {
    date: string;
    markdown: string;
    audioUrl: string | null;
    images: {
        promptSlug: string;
        url: string;
        variationIndex: number;
    }[];
}

export interface SentinelStatus {
    online: boolean;
    version?: string;
}

const SENTINEL_BASE = import.meta.env.VITE_SENTINEL_URL || (import.meta.env.PROD ? 'http://localhost:3400' : '/api/sentinel');

export function useSentinelData() {
    const [status, setStatus] = useState<SentinelStatus>({ online: false });
    const [briefings, setBriefings] = useState<string[]>([]);
    const [currentBriefing, setCurrentBriefing] = useState<Briefing | null>(null);
    const [loading, setLoading] = useState(false);

    // FALLBACK DATA (For UI Dev/Offline Mode)
    const FALLBACK_DATE = '2026-02-14';
    const FALLBACK_BRIEFING: Briefing = {
        date: FALLBACK_DATE,
        markdown: `# DAILY INTELLIGENCE ESTIMATE // 2026-02-14

## EXECUTIVE SUMMARY
Assess with high confidence that the primary strategic threat is an escalating, multi-front information campaign to force disclosure of alleged Non-Human Intelligence (NHI) programs. This campaign, now involving international political actors and direct whistleblower-legislator collaboration, creates significant volatility and erodes trust in official channels. Concurrently, data from JWST and other observatories are generating a systemic crisis for the Standard Model of Cosmology, while also confirming the widespread abundance of prebiotic organic molecules throughout the cosmos. The near-Earth domain is increasingly hazardous, evidenced by a severe G4-class solar storm, active orbital debris threats, and aggressive Russian orbital posturing, which contrasts with U.S. lunar program delays and Chinese acceleration.

## KEY INTERCEPTS

**1. NHI Disclosure & Reverse Engineering Pressure Campaign**
![The city of Varginha, Brazil](${SENTINEL_BASE}/briefings/publish/images/2026-02-14/landscape_the-city-of-varginha-brazil-shrouded-in-the-humid-pre-dawn-m_v1.png)
*   **Coordinated Political Action:** A synchronized campaign is underway to force disclosure of alleged crash-retrieval and reverse-engineering programs. Key events include a January 20 National Press Club conference hosted by James Fox, which presented international witnesses and medical evidence related to the 1996 Varginha, Brazil incident. This was preceded by a closed-door session on January 15 where Representatives Burchett, Burlison, and Luna met with the Brazilian witnesses, supported by Brazilian Senator Eduardo Girão.
*   **Whistleblower-Legislative Synergy:** A new whistleblower, Matthew Brown, has emerged, alleging a crash-retrieval program codenamed 'Immaculate Constellation'. Rep. Burlison confirmed Brown is actively assisting Congress in identifying specific classified files and locations. This represents a direct collaboration bypassing official DoD channels. The Pentagon has officially declined to search for records related to this codename.

**2. Anomalous Aerospace Phenomena & Airspace Contestation**
![Multi-colored triangular light formation](${SENTINEL_BASE}/briefings/publish/images/2026-02-14/encounter_a-wide-desolate-shot-of-a-snowy-siberian-forest-clearing-at-_v1.png)
*   **Confirmed Sightings:** AARO released two new videos in January: "PR-013, Unresolved UAP Report, Europe 2022" and "PR-011, UAP Report Undergoing Analysis, Europe 2021." A classified internal report confirms a multi-colored triangular light formation was observed over international waters on January 12.

**3. Interstellar Object 3I/ATLAS Analysis**
![Deep space view of interstellar comet 3I/ATLAS](${SENTINEL_BASE}/briefings/publish/images/2026-02-14/anomaly_deep-space-view-of-the-interstellar-comet-3i-atlas-against-t_v1.png)
*   **Anomalous Characteristics:** A multi-instrument observation campaign confirmed interstellar comet 3I/ATLAS exhibits anomalous characteristics not seen in previous interstellar visitors. Hubble observations revealed "strange" symmetrical jets and a strong sunward anti-tail. The object experienced a dramatic post-perihelion flare-up.

**4. Systemic Challenges to Standard Cosmological Model**
![Large curved monitor in astrophysics lab](${SENTINEL_BASE}/briefings/publish/images/2026-02-14/evidence_a-close-up-on-a-large-curved-monitor-in-a-dark-astrophysics-_v1.png)
*   **Early Universe Anomalies:** Multiple JWST observations systematically challenge the Lambda-CDM model. Discoveries include galaxies and structures in the early universe (e.g., JADES-1050323, MoM-z14) that are too massive, mature, and chemically enriched for their cosmic epoch.

**5. Astrobiology & Habitability Assessment**
*   **Strategic Focus Shift in Ocean Worlds:** Intelligence confirms Saturn's moon Enceladus possesses all six key elements for life (CHNOPS) and complex organic molecules. Jupiter's moon Europa shows evidence of ammonia, signaling active geology.

**6. Space Domain Operations & Threats**
*   **Severe Space Weather Event:** A G4-class geomagnetic storm and S4-class radiation storm from January 18-21 caused confirmed disruptions to GPS, radio communications, and satellite operations.

**7. High Strangeness & Consciousness Link**
![Silhouette of Congressman](${SENTINEL_BASE}/briefings/publish/images/2026-02-14/witness_the-silhouette-of-a-congressman-seen-from-behind-standing-al_v1.png)
*   **Emerging Vector:** A convergence of reports links UAP phenomena with human consciousness. This includes military witness testimony of telepathic communication ("video call placed directly into my mind").

**8. Technosignature Search Status**
*   **Methodological Refinement:** SETI programs are in a phase of data refinement, not breakthrough detection.`,
        audioUrl: '${SENTINEL_BASE}/briefings/publish/2026-02-14-broadcast.mp3',
        images: [
            { promptSlug: 'anomaly_3i_atlas', url: '${SENTINEL_BASE}/briefings/publish/images/2026-02-14/anomaly_deep-space-view-of-the-interstellar-comet-3i-atlas-against-t_v1.png', variationIndex: 1 },
            { promptSlug: 'briefing_room', url: '${SENTINEL_BASE}/briefings/publish/images/2026-02-14/briefing-room_inside-a-secure-wood-paneled-congressional-chamber-dark-exce_v1.png', variationIndex: 1 },
            { promptSlug: 'cover_capitol', url: '${SENTINEL_BASE}/briefings/publish/images/2026-02-14/cover_a-dramatic-low-angle-view-looking-up-at-the-united-states-ca_v1.png', variationIndex: 1 },
            { promptSlug: 'encounter_siberia', url: '${SENTINEL_BASE}/briefings/publish/images/2026-02-14/encounter_a-wide-desolate-shot-of-a-snowy-siberian-forest-clearing-at-_v1.png', variationIndex: 1 },
            { promptSlug: 'evidence_monitor', url: '${SENTINEL_BASE}/briefings/publish/images/2026-02-14/evidence_a-close-up-on-a-large-curved-monitor-in-a-dark-astrophysics-_v1.png', variationIndex: 1 },
            { promptSlug: 'installation_pentagon', url: '${SENTINEL_BASE}/briefings/publish/images/2026-02-14/installation_dramatic-aerial-view-of-the-pentagon-at-dusk-with-volumetric_v1.png', variationIndex: 1 },
            { promptSlug: 'landscape_varginha', url: '${SENTINEL_BASE}/briefings/publish/images/2026-02-14/landscape_the-city-of-varginha-brazil-shrouded-in-the-humid-pre-dawn-m_v1.png', variationIndex: 1 },
            { promptSlug: 'witness_congressman', url: '${SENTINEL_BASE}/briefings/publish/images/2026-02-14/witness_the-silhouette-of-a-congressman-seen-from-behind-standing-al_v1.png', variationIndex: 1 }
        ]
    };

    // Poll for system status
    useEffect(() => {
        const checkStatus = async () => {
            try {
                const res = await fetch('${SENTINEL_BASE}/health');
                if (res.ok) {
                    const data = await res.json();
                    setStatus({ online: true, version: data.version });
                } else {
                    setStatus({ online: false });
                }
            } catch {
                setStatus({ online: false });
            }
        };

        checkStatus();
        const interval = setInterval(checkStatus, 10000);
        return () => clearInterval(interval);
    }, []);

    // Fetch available briefings when online (or fallback)
    useEffect(() => {
        const fetchBriefings = async () => {
            if (status.online) {
                try {
                    const res = await fetch('${SENTINEL_BASE}/api/briefings');
                    const data = await res.json();
                    if (data.dates && data.dates.length > 0) {
                        setBriefings(data.dates);
                        return;
                    }
                } catch (e) {
                    console.error('Failed to fetch briefings:', e);
                }
            }

            // Fallback if offline or empty
            setBriefings([FALLBACK_DATE]);
        };

        fetchBriefings();
    }, [status.online]);

    // Load a specific briefing
    const loadBriefing = async (date: string) => {
        setLoading(true);
        try {
            // Try network first if online
            if (status.online) {
                const res = await fetch(`${SENTINEL_BASE}/api/briefings/${date}`);
                if (res.ok) {
                    const data = await res.json();

                    // Fixup URLs to go through proxy
                    if (data.audioUrl) {
                        data.audioUrl = `${SENTINEL_BASE}${data.audioUrl}`;
                    }
                    if (data.images) {
                        data.images = data.images.map((img: any) => ({
                            ...img,
                            url: `${SENTINEL_BASE}${img.url}`
                        }));
                    }

                    setCurrentBriefing(data);
                    return;
                }
            }
            throw new Error("Network failed or offline");
        } catch (e) {
            console.warn('Failed to load briefing from network, using fallback if available:', e);
            if (date === FALLBACK_DATE) {
                setCurrentBriefing(FALLBACK_BRIEFING);
            }
        } finally {
            setLoading(false);
        }
    };

    return {
        status,
        briefings,
        currentBriefing,
        loadBriefing,
        loading
    };
}
