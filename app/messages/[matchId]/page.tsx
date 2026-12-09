import { MessagesView } from "@/components/messages-view";

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ matchId: string }>;
}) {
  const { matchId } = await params;
  return <MessagesView selectedMatchId={matchId} />;
}
