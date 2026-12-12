import Link from "next/link";
import { BrandMark } from "./HomePageHeader";

function Footer() {
  return (
    <footer className="border-t border-border bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-6">
            <Link href="/" className="inline-flex items-center gap-2.5 font-display font-semibold tracking-tight">
              <BrandMark />
              <span className="text-base">AIO Chat</span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
              AI workspace with reusable contexts, reasoning mode, Mermaid diagrams, live previews, and local browser
              persistence.
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-sm font-medium text-foreground">Workspace</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/chat" className="transition-colors hover:text-foreground">
                  Chat
                </Link>
              </li>
              <li>
                <Link href="/contexts" className="transition-colors hover:text-foreground">
                  Contexts
                </Link>
              </li>
              <li>
                <Link href="/#capabilities" className="transition-colors hover:text-foreground">
                  Capabilities
                </Link>
              </li>
              <li>
                <Link href="/#workflow" className="transition-colors hover:text-foreground">
                  Signal Path
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-sm font-medium text-foreground">Project</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>
                <Link
                  href="https://github.com/Nahid-Mahmud/personal-ai-chatbot"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-foreground"
                >
                  GitHub Repository
                </Link>
              </li>
              <li>
                <Link
                  href="https://www.linkedin.com/in/md-nahid-mahmud/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-foreground"
                >
                  Developer LinkedIn
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-border pt-6 font-mono text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} AIO Chat. All rights reserved.</p>
          <p>Runs locally in your browser with OpenRouter and Ollama.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
