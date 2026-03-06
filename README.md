# 🛰️ The Sentinel Monitor

<div align="center">
  <p><strong>Advanced 3D Interstellar Object & Near-Earth Threat Visualization Engine</strong></p>
</div>

---

**The Sentinel Monitor** is a state-of-the-art, interactive 3D visualization engine built to track interstellar comet **3I/ATLAS (C/2025 N1)** alongside real-time orbital mechanics of the inner solar system. Built with React Three Fiber and powered by live NASA JPL telemetry, it serves as a high-fidelity situational awareness dashboard for deep space and near-Earth events.

## ✨ Core Features

*   **Real-Time 3D Solar System:** Accurately models the Sun, Mercury, Venus, Earth, Mars, Jupiter, and Saturn using precise Keplerian orbital mechanics.
*   **3I/ATLAS & NEO Tracking:** Visualizes hyperbolic trajectories, realistic cometary comas, and ion/dust tails. Includes dynamic tracking for Near-Earth Objects (NEOs).
*   **Live NASA JPL Integration:** Directly queries NASA's Small-Body Database (SBDB) and Horizons APIs for up-to-the-minute ephemeris and physical data.
*   **Temporal Scrubbing:** Interactive timeline allows users to scrub from June 2025 through September 2026, forecasting orbital overlaps and close approaches.
*   **Advanced HUD & Telemetry:** Features a cinematic overlay delivering live telemetry, including AU distance to Sun/Earth, orbital velocity, and physical anomaly reports.
*   **System Defcon Alerts:** Integrated intelligence briefings and anomaly detection modules.

## 🚀 Quick Start & Installation

We've made it as seamless as possible to deploy the Sentinel Monitor. You can run it locally via Bun/Node or instantiate a fully containerized instance using Docker.

### Option A: Docker Deployment (Recommended)
The easiest way to get the system running locally without configuring Node environments.

```bash
# Clone the repository
git clone https://github.com/yourusername/the-sentinel-monitor.git
cd the-sentinel-monitor

# Spin up the container (runs on port 80)
docker compose up -d
```
Access the dashboard at `http://localhost:80`.

### Option B: Local Development
For development or manual execution, we recommend using [Bun](https://bun.sh/) for optimal speed.

```bash
# 1. Install dependencies
bun install

# 2. Start the development server
bun run dev

# 3. Build for production (optional)
bun run build
```

## 🛠 Tech Stack

*   **Frontend Framework:** React 19 + TypeScript + Vite
*   **3D Rendering:** Three.js + React Three Fiber + Drei
*   **Post-Processing:** React Postprocessing (Bloom, Chromatic Aberration, ACES Filmic Tone Mapping)
*   **State Management:** Zustand
*   **Styling:** Tailwind CSS v4
*   **Data Providers:** NASA JPL SSD APIs (SBDB, Horizons), NASA NeoWs, DONKI

## 📡 Data Integrity

All orbital elements, physical parameters, and threat assessments are sourced dynamically from the **NASA/JPL-Caltech Small-Body Database** and the **Horizons Ephemeris System**. The Sentinel Monitor applies secular rate corrections for sub-arcsecond accuracy where possible.

---
<div align="center">
  <i>"Vigilance in the dark forest."</i>
</div>
