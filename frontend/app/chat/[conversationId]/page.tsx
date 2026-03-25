import { ChatRoom } from "@/components/chat-room";

interface ChatRoomPageProps {
  params: Promise<{
    conversationId: string;
  }>;
}

export default async function ChatRoomPage({ params }: ChatRoomPageProps) {
  const { conversationId } = await params;

  return <ChatRoom conversationId={conversationId} />;
}
