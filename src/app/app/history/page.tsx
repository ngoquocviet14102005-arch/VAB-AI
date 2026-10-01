import { requireUser } from "@/modules/auth/application/session";
import { HistoryWorkspace } from "@/components/history-workspace";

export const metadata = {
  title: "Lịch sử hội thoại · VAB Intelligence"
};

export default async function HistoryPage() {
  await requireUser();
  return <HistoryWorkspace />;
}
