# Personal AI Chatbot

A Next.js App Router AI chatbot application powered by OpenRouter's Free Models Router, featuring reusable system contexts, multi-conversation persistence, streaming responses, and multimodal image and PDF attachments.

## Key Features

- **OpenRouter Auto-Routing**: Routes requests through OpenRouter's Free Models Router (`openrouter/free`, 200k context window) without manual model switching
- **Streaming Responses & Abort**: Real-time SSE response streaming with frame-batched updates, pinned auto-scroll, and one-click generation stop
- **Multimodal Attachments**:
  - **Images**: Attach up to 4 images per message (8 per request) in PNG, JPEG, WebP, or GIF format; automatically resized and compressed client-side (max 1600px, <= 750 KB processed, <= 10 MB raw), stored in IndexedDB, and viewable in a lightbox
  - **PDFs**: Attach 1 PDF per message/request (up to 2 MB) for document analysis
- **Context Management**: Create, edit, and switch between reusable system contexts from the `/contexts` library or directly from the chat header
- **YouTube Notebooks**: Collect YouTube videos in a notebook at `/notebooks`, ask questions answered from their transcripts, and open each cited moment on YouTube
- **Reasoning Mode**: Toggle reasoning output directly from the chat input and inspect collapsible model thinking steps in responses
- **Conversation Persistence & Search**: Multi-thread chat history with dedicated routes (`/chat`, `/chat/[id]`) persisted locally in `localStorage` via Redux Persist, plus sidebar search filtering
- **Message Actions**: Regenerate assistant responses or edit and resend previous messages
- **Rich Markdown, Diagrams & Previews**:
  - GitHub Flavored Markdown (tables, lists, blockquotes) via `react-markdown` + `remark-gfm`, with syntax-highlighted code blocks and copy-to-clipboard via `react-syntax-highlighter`
  - **Mermaid Diagrams**: Render Mermaid diagrams with zoom, pan, and SVG/PNG export
  - **HTML & SVG Previews**: Live rendered previews with code view toggle
  - **Interactive Data Blocks**: Specialized viewer for CSV, JSON, and diff blocks
- **Responsive Design & Dark/Light Mode**: Mobile-friendly sidebar navigation and `next-themes` theme switching

## Tech Stack

- **Framework**: Next.js 15.3 (App Router) with React 19 & TypeScript 5
- **Styling**: Tailwind CSS 4 with `tw-animate-css`
- **UI Components**: shadcn/ui & Radix UI primitives
- **State Management**: Redux Toolkit with Redux Persist (`localStorage`) + IndexedDB image storage
- **Animations & Icons**: Framer Motion, Lucide React, React Icons
- **Markdown & Code Highlighting**: `react-markdown`, `remark-gfm`, `react-syntax-highlighter`
- **Theme & Notifications**: `next-themes`, `react-toastify`

## Getting Started

### Prerequisites

- Node.js 18+ (20+ recommended)
- `npm`, `pnpm`, `yarn`, or `bun`

### Installation & Development

1. Install dependencies:

```bash
npm install
# or
pnpm install
```

2. Configure environment variables (see [Environment Configuration](#environment-configuration)).

3. Run the development server:

```bash
npm run dev
# or
pnpm dev
# or
yarn dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to view the application.

### Available Scripts

- `npm run dev` — Start the Next.js development server with Turbopack
- `npm run build` — Build the production application
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint

## Environment Configuration

Copy `.env.example` to `.env.local` in the project root and fill in your values:

```bash
cp .env.example .env.local
```

```bash
# Server-side OpenRouter API Key (used by /api/chat; never prefix with NEXT_PUBLIC_)
# Get your API key from https://openrouter.ai/
OPENROUTER_API_KEY="your-openrouter-api-key"

# Optional: Site URL sent as HTTP-Referer to OpenRouter (defaults to request origin or http://localhost:3000)
# NEXT_PUBLIC_SITE_URL="https://your-domain.com"
```

### Getting an OpenRouter API Key

1. Visit [OpenRouter](https://openrouter.ai/)
2. Create an account or sign in
3. Navigate to your API settings
4. Generate a new API key
5. Copy the key into `OPENROUTER_API_KEY` in `.env.local`

### Security Notes

- Never commit `.env.local` to version control (`.env*` is ignored in `.gitignore`)
- Never expose `OPENROUTER_API_KEY` with a `NEXT_PUBLIC_` prefix
- For production deployments, configure these environment variables in your hosting platform (Vercel, Netlify, etc.)

## Project Structure

```text
src/
├── app/
│   ├── (chat)/
│   │   ├── chat/
│   │   │   ├── [id]/      # Individual conversation route (/chat/[id])
│   │   │   └── page.tsx   # Main chat workspace (/chat)
│   │   └── contexts/      # System context management (/contexts)
│   ├── (main)/            # Landing page (/)
│   └── api/
│       └── chat/route.ts  # Server-side OpenRouter streaming proxy
├── components/
│   ├── chat/              # Chat header, input, message list, diagrams, previews, attachments
│   ├── context/           # Context cards and add/edit/delete modals
│   ├── editor/            # Rich text/prompt editor components
│   ├── home/              # Landing page sections and motion primitives
│   ├── layout/            # AppShell, Sidebar, NavItem
│   ├── providers/         # ReduxProvider and ThemeProvider
│   ├── shared/            # ThemeChange toggle
│   └── ui/                # shadcn/ui & Radix UI components
├── data/                  # Model configuration (openrouter/free) and feature metadata
├── lib/                   # Payload builders, image/PDF validation, IndexedDB storage, utils
├── redux/                 # Store, hooks, RTK Query baseApi, and feature slices
├── types/                 # TypeScript type definitions
└── utils/                 # OpenRouter streaming client, error mapping
```

## Usage

1. **Open the Workspace**: Navigate to `/chat` from the landing page (or go directly to `/chat`).
2. **Select or Create a Context**: Pick an existing system context from the header dropdown, click `+` to create one inline, or manage all contexts at `/contexts`.
3. **Send Prompts & Attachments**: Type your message (Enter to send, Shift+Enter for a new line) and optionally attach images or a PDF.
4. **Stream & Manage Threads**: Watch responses stream in real time, stop generation mid-stream if needed, and switch or start new conversations from the sidebar.

## Deployment

The easiest way to deploy this Next.js app is using the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme). See the [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

### Docker (Standalone)

Build the minimal multi-stage image:

```bash
docker build -t personal-ai-chatbot .
```

Run the container in detached mode on port `3000`:

```bash
docker run -d \
  --name personal-ai-chatbot \
  -p 3000:3000 \
  --env-file .env.local \
  --restart unless-stopped \
  personal-ai-chatbot
```

Or pass the API key directly with `-e`:

```bash
docker run -d \
  --name personal-ai-chatbot \
  -p 3000:3000 \
  -e OPENROUTER_API_KEY="your-openrouter-api-key" \
  --restart unless-stopped \
  personal-ai-chatbot
```

> **Note:** Docker's `--env-file` does not strip quotes around values. If you use `--env-file .env.local`, ensure `OPENROUTER_API_KEY=your-key` is unquoted. Never bake `OPENROUTER_API_KEY` into the image.

Useful container commands:

```bash
docker logs -f personal-ai-chatbot
docker stop personal-ai-chatbot && docker rm personal-ai-chatbot
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
