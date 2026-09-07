import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import AuthForm from "@/components/AuthForm";

const GOOGLE_ERRORS: Record<string, string> = {
  google: "Google sign-in failed. Please try again.",
  suspended: "This account has been suspended. Contact support if you think this is a mistake.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : undefined;
  if (await getCurrentUser()) redirect(safeNext ?? "/dashboard");
  return (
    <AuthForm
      mode="login"
      next={safeNext}
      googleError={error ? GOOGLE_ERRORS[error] ?? null : null}
    />
  );
}
