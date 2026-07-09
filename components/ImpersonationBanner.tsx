import { EyeIcon } from "@phosphor-icons/react/dist/ssr";
import { getImpersonator, getCurrentUser } from "@/lib/auth";
import { stopImpersonationAction } from "@/lib/actions";
import SubmitButton from "@/components/SubmitButton";

/**
 * Sticky warning shown across the dashboard while a super admin is acting
 * inside someone else's account. Renders nothing in a normal session.
 */
export default async function ImpersonationBanner() {
  const impersonator = await getImpersonator();
  if (!impersonator) return null;
  const target = await getCurrentUser();

  return (
    <div className="sticky top-0 z-40 border-b border-amber-300 bg-amber-100 text-amber-900">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm">
        <span className="flex items-center gap-2">
          <EyeIcon size={16} weight="bold" className="shrink-0" />
          <span>
            Viewing{" "}
            <strong>{target?.email ?? "this account"}</strong> as super admin
            {impersonator.email ? (
              <span className="hidden text-amber-700 sm:inline">
                {" "}
                · signed in as {impersonator.email}
              </span>
            ) : null}
          </span>
        </span>
        <form action={stopImpersonationAction}>
          <SubmitButton
            pendingText="Exiting…"
            className="btn btn-sm bg-amber-900 text-amber-50 hover:opacity-90"
          >
            Exit to super admin
          </SubmitButton>
        </form>
      </div>
    </div>
  );
}
