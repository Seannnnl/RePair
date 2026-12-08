import type { Category, Grade, MatchStatus } from "@/lib/contracts";

export interface ConversationSummary {
  id: string;
  otherUserId: string;
  otherUserName: string;
  listingTitle: string;
  category: Category;
  grade: Grade;
  imageUrl: string | null;
  handoverPlace: string;
  availability: string;
  listingStatus: "waiting" | "matched" | "handed_over";
  matchStatus: MatchStatus;
  latestMessage: string;
  latestMessageAt: string;
  latestSenderId: string | null;
}

export interface ChatMessage {
  id: string;
  senderId: string | null;
  senderName: string | null;
  content: string;
  createdAt: string;
}

export interface ConversationDetails extends ConversationSummary {
  messages: ChatMessage[];
}
