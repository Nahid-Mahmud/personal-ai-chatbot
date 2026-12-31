# Personal AI Chatbot

[![Next.js](https://img.shields.io/badge/Next.js-15.3-000000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

A Next.js App Router frontend for **AIO Chat** — featuring authenticated streaming AI chat, reusable system contexts, multimodal image and PDF attachments, source-grounded YouTube and PDF notebooks with citations, and an admin panel.

> **Note:** This version is not hosted — run it on your local machine.

## Repositories

- **Frontend:** [Nahid-Mahmud/personal-ai-chatbot](https://github.com/Nahid-Mahmud/personal-ai-chatbot)
- **Backend:** [Nahid-Mahmud/aio-chat-backend-fastapi](https://github.com/Nahid-Mahmud/aio-chat-backend-fastapi)

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [Application Routes](#application-routes)
- [Project Structure](#project-structure)
- [Docker](#docker)
- [Security Notes](#security-notes)
- [Contributing](#contributing)

## Overview

This repository provides the web client for AIO Chat. It communicates with the companion [FastAPI backend](https://github.com/Nahid-Mahmud/aio-chat-backend-fastapi) over REST and streaming HTTP/SSE via Axios and RTK Query (`NEXT_PUBLIC_BACKEND_URL`). Conversation threads are persisted locally in the browser (`localStorage` via Redux Persist) and images are stored in IndexedDB.

```mermaid
flowchart LR
    User([Browser]) --> Next["Next.js App Router\n(localhost:3000)"]
    Next -->|"REST / SSE\nNEXT_PUBLIC_BACKEND_URL"| API["FastAPI Backend\n(localhost:8000/api/v1)"]
    Next --> Local["localStorage + IndexedDB"]
```

## Features

- **Authentication & Accounts**: Email/password login and registration, plus optional Google Sign-In (`NEXT_PUBLIC_GOOGLE_CLIENT_ID`).
- **Streaming AI Chat**: Real-time streamed responses with pinned auto-scroll, abort/stop generation, message editing, and response regeneration.
- **Reasoning Mode**: Toggle reasoning output from the chat composer and inspect collapsible thinking steps.
- **Multimodal Attachments**:
  - **Images**: Attach PNG, JPEG, WebP, or GIF images with client-side resizing/compression, IndexedDB persistence, and lightbox viewing.
  - **PDFs**: Attach PDF documents for inline analysis inside chat.
- **Reusable System Contexts**: Create, edit, delete, and switch system contexts from `/contexts` or the chat header.
- **Source-Grounded Notebooks (`/notebooks`)**:
  - Add YouTube videos and upload PDF documents as notebook sources.
  - Track source ingestion status in real time via SSE.
  - Ask questions grounded in selected sources with inline citation tooltips, citation lists, and an integrated PDF viewer (`react-pdf`).
- **Admin Dashboard (`/admin`)**: Manage users and toggle feature flags.
- **Rich Output Rendering**:
  - GitHub Flavored Markdown (`react-markdown`, `remark-gfm`) with math typesetting (`remark-math`, `rehype-katex`, `katex`).
  - Syntax-highlighted code blocks with copy-to-clipboard (`react-syntax-highlighter`).
  - Interactive **Mermaid** diagrams (`mermaid`) with zoom, pan, and export.
  - Live **HTML & SVG** previews with source toggle.
  - Structured viewers for CSV, JSON, and diff blocks.
- **Responsive UI & Theming**: Mobile-friendly sidebar navigation and dark/light mode via `next-themes`.

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| Framework | Next.js 15.3 (App Router), React 19, TypeScript 5 |
| Styling & UI | Tailwind CSS 4, `tw-animate-css`, shadcn/ui, Radix UI |
| State & Data | Redux Toolkit, RTK Query, Redux Persist (`localStorage`), Axios, IndexedDB |
| Rendering | `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, `katex`, `mermaid`, `react-syntax-highlighter`, `react-pdf` |
| Motion & Icons | Framer Motion, Lucide React, React Icons |
| UX & Theme | `next-themes`, `react-toastify` |

## Prerequisites

- **Node.js** 18+ (20+ recommended)
- **Package manager**: `npm` or `pnpm` (or `yarn` / `bun`)
- **Running backend**: Start the [AIO Chat Backend](https://github.com/Nahid-Mahmud/aio-chat-backend-fastapi) locally before signing in or using chat/notebook features.

## Getting Started

1. **Clone the repository**

   ```bash
   git clone https://github.com/Nahid-Mahmud/personal-ai-chatbot.git
   cd personal-ai-chatbot
   ```

2. **Install dependencies**

   ```bash
   pnpm install
   # or
   npm install
   ```

3. **Configure environment variables**

   ```bash
   cp .env.example .env.local
   ```

   Ensure `NEXT_PUBLIC_BACKEND_URL` points to your local FastAPI backend (default: `http://localhost:8000/api/v1`).

4. **Start the development server**

   ```bash
   pnpm dev
   # or
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Environment Variables

| Variable | Required | Default / Example | Description |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_BACKEND_URL` | Yes | `http://localhost:8000/api/v1` | Base URL of the FastAPI backend API used by Axios and RTK Query. |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | No | *(empty)* | Google OAuth 2.0 Web Client ID. Must match the backend `GOOGLE_CLIENT_ID` to enable Google Sign-In. |

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server with Turbopack. |
| `npm run build` | Build the production bundle. |
| `npm run start` | Start the production server. |
| `npm run lint` | Run ESLint. |

## Application Routes

| Route | Description |
| :--- | :--- |
| `/` | Landing page |
| `/login`, `/register` | Authentication pages |
| `/chat` | Main chat workspace |
| `/chat/[id]` | Individual conversation thread |
| `/contexts` | Reusable system context library |
| `/notebooks` | YouTube & PDF notebook workspace |
| `/admin` | Admin dashboard (users and feature flags) |

## Project Structure

```text
src/
├── app/
│   ├── (auth)/             # Login and registration routes
│   ├── (chat)/             # Authenticated workspace (/chat, /contexts, /notebooks, /admin)
│   └── (main)/             # Public landing page (/)
├── components/
│   ├── admin/              # UsersTab, FeatureFlagsTab
│   ├── auth/               # AuthShell, LoginForm, RegisterForm, GoogleSignInButton
│   ├── chat/               # ChatInterface, messages, input, Mermaid/HTML/Data blocks, attachments
│   ├── context/            # Context cards and CRUD modals
│   ├── home/               # Landing page sections and motion primitives
│   ├── layout/             # AppShell, Sidebar, NavItem
│   ├── notebook/           # SourcesPanel, NotebookWorkspace, PdfViewerPanel, citations
│   ├── providers/          # ThemeProvider
│   ├── shared/             # Shared UI (ThemeChange)
│   └── ui/                 # shadcn/ui & Radix UI primitives
├── data/                   # Model configs and feature metadata
├── hooks/                  # Session, notebook chat, and source selection hooks
├── lib/                    # Payload builders, streaming, media hydration, IndexedDB, Mermaid/citation utils
├── redux/                  # Store, ReduxProvider, Axios/RTK Query baseApi, feature slices
├── types/                  # TypeScript definitions (chat, notebook)
├── utils/                  # OpenRouter helper and error mapping
└── middleware.ts           # Route middleware
```

## Docker

### Using Docker Compose

```bash
docker compose up --build
```

The app runs on `http://localhost:3000` with a built-in healthcheck and loads environment variables from `.env.local`.

### Standalone Docker Build

```bash
docker build -t personal-ai-chatbot .

docker run -d \
  --name personal-ai-chatbot \
  -p 3000:3000 \
  --env-file .env.local \
  --restart unless-stopped \
  personal-ai-chatbot
```

> **Note:** Docker's `--env-file` does not strip quotes around values. Keep values unquoted in `.env.local` when running with `--env-file`.

Useful commands:

```bash
docker logs -f personal-ai-chatbot
docker stop personal-ai-chatbot && docker rm personal-ai-chatbot
```

## Security Notes

- Never commit `.env.local` to version control (`.env*` is gitignored).
- Only expose public, non-secret variables with the `NEXT_PUBLIC_` prefix. Keep API keys (such as `OPENROUTER_API_KEY`, `JWT_SECRET_KEY`, and storage secrets) strictly in the backend `.env`.

## Contributing

Contributions are welcome. Open an issue or submit a pull request with a clear description of your changes.
