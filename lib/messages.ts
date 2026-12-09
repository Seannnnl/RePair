import type { Category, Grade, MatchStatus } from "@/lib/contracts";

export interface ConversationSummary {
  id: string;
  otherUserId: string;
  otherUserName: string;
  role: "giver" | "requester"; // the current user's side of this match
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

// ---------------------------------------------------------------------------
// Handover (C5, SPEC §10a hand-off 3)
//   Giver taps "Mark as handed over":  matched → handed_over
//   Requester taps "Mark as received":  matched → received
//   The other person taps next:         handed_over / received → completed
// ---------------------------------------------------------------------------

export type HandoverRole = ConversationSummary["role"];

/** The match status after this person taps their button, or null if their tap changes nothing. */
export function nextMatchStatus(role: HandoverRole, status: MatchStatus): MatchStatus | null {
  if (status === "completed") return null;
  if (role === "giver") {
    if (status === "matched") return "handed_over";
    if (status === "received") return "completed";
    return null; // already marked as handed over
  }
  if (status === "matched") return "received";
  if (status === "handed_over") return "completed";
  return null; // already marked as received
}

/** True once this person has tapped their button (or the handover is complete). */
export function hasConfirmed(role: HandoverRole, status: MatchStatus): boolean {
  return nextMatchStatus(role, status) === null;
}
