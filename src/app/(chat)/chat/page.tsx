import { ChatInterface } from "@/components/chat/ChatInterface";


export default function Home() {
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-background">
      <ChatInterface />
    </div>
  );
}
