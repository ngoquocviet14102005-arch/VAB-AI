import { redirect } from "next/navigation";
import { getCurrentUser } from "@/modules/auth/application/session";
import { LoginScene } from "@/components/login-scene";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ from?: string; returnTo?: string; error?: string }>;
}) {
  if (await getCurrentUser()) {
    redirect("/app");
  }
  const { from, returnTo: searchReturnTo, error } = await searchParams;
  const effectiveReturnTo = searchReturnTo || from || "/app";

  return <LoginScene returnTo={effectiveReturnTo} error={error} />;
}
