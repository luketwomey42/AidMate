# EMS AI Assistant

## Overview

This is an AI-powered browser extension assistant designed for EMTs and paramedics. The application provides three core features:

1. **Medical Advice Chat** - Real-time AI consultation for field medical questions with medication dosages, contraindications, and treatment recommendations
2. **PCR Narrative Assistant** - AI-enhanced Patient Care Report narrative writing and formatting
3. **Document Scanner** - OCR-based extraction of medical document fields from uploaded images

The application is built as a full-stack web app with a React frontend and Express backend, designed to eventually function as a browser extension with a slide-in side panel interface.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight client-side routing)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom medical-grade color scheme optimized for high contrast (WCAG AAA compliance)
- **Fonts**: Inter for UI text, JetBrains Mono for medical codes and dosages
- **Theming**: Light/dark mode with localStorage persistence

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript with ESM modules
- **API Pattern**: RESTful endpoints under `/api/*` prefix
- **AI Integration**: OpenAI API (via Replit AI Integrations) for chat completions and image analysis
- **Streaming**: Server-sent events for real-time AI response streaming

### Data Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: `shared/schema.ts` contains all database table definitions
- **Validation**: Zod schemas generated from Drizzle schemas via drizzle-zod
- **Current Storage**: In-memory storage implementation (`MemStorage` class) with interface for future database migration

### Build System
- **Dev Server**: Vite with HMR for frontend, tsx for backend
- **Production Build**: esbuild bundles server, Vite builds client to `dist/public`
- **Path Aliases**: `@/*` maps to `client/src/*`, `@shared/*` maps to `shared/*`

### Key Design Decisions
- **Shared Types**: Schema definitions in `shared/` directory are imported by both frontend and backend
- **Streaming AI Responses**: Medical advice and narrative enhancement use SSE for real-time feedback
- **Medical-Specific Prompts**: System prompts are tuned for EMS terminology, protocols, and field conditions
- **Keyboard Shortcuts**: Alt+E toggles panel, Alt+1/2/3 switches tabs, Escape closes

## External Dependencies

### AI Services
- **OpenAI API** (via Replit AI Integrations): Powers medical advice chat, narrative enhancement, and document field extraction
- Environment variables: `AI_INTEGRATIONS_OPENAI_API_KEY`, `AI_INTEGRATIONS_OPENAI_BASE_URL`

### Database
- **PostgreSQL**: Required for production persistence
- Environment variable: `DATABASE_URL`
- Database migrations stored in `./migrations` directory

### Key NPM Packages
- `openai`: Official OpenAI client for AI completions
- `drizzle-orm` / `drizzle-kit`: Database ORM and migration tooling
- `@tanstack/react-query`: Async state management
- `@radix-ui/*`: Accessible UI primitives
- `p-limit` / `p-retry`: Rate limiting and retry logic for batch AI operations