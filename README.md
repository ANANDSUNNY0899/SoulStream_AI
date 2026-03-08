# 🌊 SoulStream AI: The Creator's Sanctuary

![SoulStream AI Hero](https://picsum.photos/seed/soulstream-manifest/1200/400?blur=1)

> **Manifest your vision.** SoulStream AI is a high-end, automated content manifestation platform designed for spiritual, psychological, and technical creators.

[![Star on GitHub](https://img.shields.io/badge/⭐-Star%20on%20GitHub-yellow?style=for-the-badge)](https://github.com)

## ✨ Core Features

- **Manifestation Engine**: Generate compelling scripts optimized for short-form vertical video using Gemini 3.1 Pro.
- **Cinematic Backgrounds**: Create atmospheric, high-quality background clips tailored for Reels and Shorts using Veo video generation.
- **High-Fidelity Narration**: Transform scripts into emotive AI voiceovers that resonate with your audience.
- **Automated Merging**: One-click integration of visual manifestations and vocal narrations into a single, ready-to-post video.
- **Creator's Library**: Save and manage your manifested visions in a personal library.
- **Visual Vibes**: Choose from curated aesthetic profiles like *Ethereal*, *Cinematic*, *Minimalist*, *Cyberpunk*, and *Nature*.

## 🎨 Visual Preview

| Cinematic Manifestation | Creator's Studio |
| :---: | :---: |
| ![Manifestation](https://picsum.photos/seed/soul-manifest/600/800) | ![Studio](https://picsum.photos/seed/soul-studio/600/800) |

*The SoulStream interface features a refined "Warm Organic" aesthetic, combining soft earth tones with high-end cinematic visuals.*

## 🛠️ Technical Architecture

- **Frontend**: React 18+ with TypeScript, styled with Tailwind CSS for a refined, "crafted" aesthetic.
- **Animations**: Immersive transitions and layout animations powered by `motion/react`.
- **Backend**: Express.js server handling video processing, API key management, and data persistence.
- **AI Integration**: Deep integration with the Google Gemini API (`@google/genai`) for text, audio, and video generation.
- **Persistence**: SQLite database for user accounts, preferences, and video manifestations.
- **Resilience**: Advanced multi-stage download strategies for remote assets and robust API key validation.

## 🚀 Getting Started

### Prerequisites

- Node.js (Latest LTS recommended)
- A Gemini API Key (with access to Veo video generation)

### Installation

1. Clone the repository.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables (see `.env.example`):
   - `GEMINI_API_KEY`: Your primary API key.
   - `SESSION_SECRET`: A secure string for session management.

### Development

Start the development server (Express + Vite):
```bash
npm run dev
```

The application will be accessible at `http://localhost:3000`.

## 🎨 Design Philosophy

SoulStream AI follows a "Warm Organic / Cultural" design recipe, utilizing:
- **Typography**: Serif headers (Cormorant Garamond) paired with clean sans-serif body text (Inter).
- **Palette**: Earth tones (Olive, Cream, Off-white) for a human, approachable feel.
- **Layout**: Large rounded corners (32px+), pill-shaped elements, and subtle glassmorphism.

## 🛡️ Security & Reliability

- **API Key Safety**: Prioritizes user-provided keys via a secure selection dialog, falling back to environment variables only when necessary.
- **Robust Downloads**: Implements a 4-stage fallback strategy for remote video downloads to ensure maximum uptime.
- **Type Safety**: Fully typed codebase with strict TypeScript configurations.

---
*Crafted for creators who manifest the future.*
