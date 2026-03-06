# Vortex System Architecture

Vortex is a sophisticated celestial object tracking and monitoring application (often branded as the "Sentinel Watch" monitoring center) built using modern web technologies.

## Tech Stack
- **Frontend Framework**: React with Vite
- **Styling**: Tailwind CSS
- **Language**: TypeScript
- **3D Rendering Engine**: Three.js / React Three Fiber
- **Backend APIs**: NASA / JPL SSD REST APIs

## Core Modules
- **`src/types/index.ts`**: Contains all data interfaces and domain-specific types ( OrbitalElements, PlanetData, NASA API Responses ).
- **`src/utils/api.ts`**: Houses fetcher functions interacting directly with external API endpoints.
- **`vite.config.ts`**: Configures proxies (like `/api/jpl`, `/api/horizons`, `/api/nasa`) to securely and seamlessly route requests to NASA APIs avoiding CORS issues where applicable.

## API Integration Architecture
Vortex communicates directly with public APIs through Vite proxies. The primary data sources include:
- JPL Small Body Database (SBDB)
- JPL Horizons (Ephemeris computations)
- JPL Sentry (Impact Hazards)
- JPL Scout (Early Warnings)
- JPL Fireball API
- NASA NeoWs, DONKI, and APOD

This system ensures accurate, high-fidelity data feeds for a realtime and aesthetic space situation room.
