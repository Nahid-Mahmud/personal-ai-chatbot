import { ChatInterface } from "@/components/chat/ChatInterface";

export default async function ChatByIdPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-background">
      <ChatInterface conversationId={decodeURIComponent(id)} />
    </div>
  );
}

