import { Suspense } from "react";
import { requireUser } from "@/modules/auth/application/session";
import { ChatWorkspace } from "@/components/chat-workspace";

export const dynamic = "force-dynamic";

export default async function WorkspaceHome() {
  const user = await requireUser();
  return (
    <Suspense fallback={null}>
      <ChatWorkspace firstName={user.firstName} showWelcome />
    </Suspense>
  );
}
