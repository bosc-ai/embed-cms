"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomBytes } from "crypto";
import { prisma } from "./db";
import {
  hashPassword,
  verifyPassword,
  createSession,
  destroySession,
  getSession,
  requireUser,
  requireSuperAdmin,
} from "./auth";
import {
  requireAccount,
  requireCapability,
  accountCan,
} from "./account";
import { isAssignableRole, type AssignableRole } from "./roles";
import { isBillingCycle, isPlanTier } from "./plans";
import { blogPathFromUrl } from "./paths";
import { detectStack } from "./detect";
import { generatePublicKey, slugify } from "./keys";
import { parseFaqs } from "./content";
import type { FormState } from "./types";

const POST_TYPES = ["blog", "article", "case-study", "help-center", "resource"];

type WebhookPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverImage: string | null;
  type: string;
  status: string;
  tags: string | null;
  publishedAt: Date | null;
};

async function triggerWebhook(
  siteId: string,
  event: "post.saved" | "post.deleted",
  post: WebhookPost
) {
  try {
    const site = await prisma.site.findUnique({
      where: { id: siteId },
      select: { webhookUrl: true },
    });
    if (!site?.webhookUrl) return;

    fetch(site.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event,
        timestamp: new Date().toISOString(),
        post: {
          id: post.id,
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt,
          content: post.content,
          coverImage: post.coverImage,
          type: post.type,
          status: post.status,
          tags: post.tags,
          publishedAt: post.publishedAt,
        },
      }),
    }).catch((err) => {
      console.error(`Failed to trigger webhook for site ${siteId}:`, err);
    });
  } catch (err) {
    console.error(`Error in triggerWebhook for site ${siteId}:`, err);
  }
}

/* ----------------------------- Authentication ---------------------------- */

/** Only allow same-origin relative paths as post-auth redirects. */
function safeNext(value: FormDataEntryValue | null): string {
  const next = String(value ?? "");
  return next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export async function signupAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password)
    return { error: "Email and password are required.", email, name };
  if (password.length < 8)
    return { error: "Password must be at least 8 characters.", email, name };

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing)
    return { error: "An account with that email already exists.", email, name };

  const user = await prisma.user.create({
    data: { email, name: name || null, password: await hashPassword(password) },
  });
  await createSession(user.id);
  redirect(safeNext(formData.get("next")));
}

export async function loginAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.password))) {
    return { error: "Invalid email or password.", email };
  }
  if (user.status === "suspended") {
    return {
      error: "This account has been suspended. Contact support if you think this is a mistake.",
      email,
    };
  }
  await createSession(user.id);
  redirect(safeNext(formData.get("next")));
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

/* --------------------------------- Sites ---------------------------------- */

export async function createSiteAction(formData: FormData) {
  const account = await requireCapability("create_sites");
  const name = String(formData.get("name") ?? "").trim() || "Untitled site";
  const domain = String(formData.get("domain") ?? "").trim() || null;

  const site = await prisma.site.create({
    data: {
      name,
      domain,
      publicKey: generatePublicKey(),
      userId: account.ownerId,
    },
  });
  revalidatePath("/dashboard");
  redirect(`/dashboard/sites/${site.id}`);
}

export async function updateSiteAction(formData: FormData) {
  const account = await requireCapability("edit_sites");
  const siteId = String(formData.get("siteId") ?? "");
  const site = await prisma.site.findFirst({
    where: { id: siteId, userId: account.ownerId },
  });
  if (!site) redirect("/dashboard");

  // Normalize the custom domain to a bare hostname (blog.example.com).
  const rawCd = String(formData.get("customDomain") ?? "").trim().toLowerCase();
  const customDomain =
    rawCd
      .replace(/^https?:\/\//, "")
      .replace(/\/.*$/, "")
      .replace(/:\d+$/, "")
      .trim() || null;

  const webhookUrl = String(formData.get("webhookUrl") ?? "").trim() || null;
  const logoUrl = String(formData.get("logoUrl") ?? "").trim() || null;

  // NB: blogBaseUrl is intentionally NOT set here — it's owned by the Connect
  // wizard (setSiteBlogUrl). This form doesn't submit it, so touching it would
  // wipe the customer's publish URL on every settings save.
  const common = {
    name: String(formData.get("name") ?? site.name).trim() || site.name,
    domain: String(formData.get("domain") ?? "").trim() || null,
    webhookUrl,
    logoUrl,
    themeColor: String(formData.get("themeColor") ?? site.themeColor),
  };

  try {
    await prisma.site.update({
      where: { id: site.id },
      data: { ...common, customDomain },
    });
  } catch {
    // A unique-constraint clash on customDomain (already used by another site)
    // — save everything except that domain so the form doesn't hard-fail.
    await prisma.site.update({
      where: { id: site.id },
      data: common,
    });
  }
  revalidatePath(`/dashboard/sites/${site.id}`);
  revalidatePath(`/sites/${site.publicKey}/blog`);
}

export async function deleteSiteAction(formData: FormData) {
  const account = await requireCapability("delete_sites");
  const siteId = String(formData.get("siteId") ?? "");
  await prisma.site.deleteMany({
    where: { id: siteId, userId: account.ownerId },
  });
  revalidatePath("/dashboard");
  redirect("/dashboard");
}

/* --------------------------------- Posts ---------------------------------- */

async function uniqueSlug(siteId: string, base: string, ignoreId?: string) {
  const slug = slugify(base) || "post";
  let candidate = slug;
  for (let i = 0; i < 50; i++) {
    const clash = await prisma.post.findFirst({
      where: { siteId, slug: candidate, ...(ignoreId ? { NOT: { id: ignoreId } } : {}) },
      select: { id: true },
    });
    if (!clash) return candidate;
    candidate = `${slug}-${randomBytes(2).toString("hex")}`;
  }
  return `${slug}-${randomBytes(4).toString("hex")}`;
}

export async function savePostAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const account = await requireAccount();
  if (!accountCan(account, "manage_posts"))
    return { error: "You don't have permission to edit posts." };
  const siteId = String(formData.get("siteId") ?? "");
  const postId = String(formData.get("postId") ?? "");
  const intent = String(formData.get("intent") ?? "save"); // save | publish | unpublish

  const site = await prisma.site.findFirst({
    where: { id: siteId, userId: account.ownerId },
    select: { id: true },
  });
  if (!site) return { error: "Site not found." };

  const title = String(formData.get("title") ?? "").trim();
  if (!title) return { error: "A title is required." };

  // Don't let an empty post go live — it renders as a blank page on the
  // customer's site (a common "I published but nothing shows" trap).
  if (intent === "publish" && !String(formData.get("content") ?? "").trim()) {
    return {
      error: "This post has no content yet — add some text before publishing.",
    };
  }

  let type = String(formData.get("type") ?? "blog");
  if (!POST_TYPES.includes(type)) type = "blog";

  const tags =
    String(formData.get("tags") ?? "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .join(", ") || null;

  const data = {
    title,
    excerpt: String(formData.get("excerpt") ?? "").trim() || null,
    coverImage: String(formData.get("coverImage") ?? "").trim() || null,
    content: String(formData.get("content") ?? ""),
    type,
    tags,
    metaTitle: String(formData.get("metaTitle") ?? "").trim() || null,
    metaDescription:
      String(formData.get("metaDescription") ?? "").trim() || null,
    cardColor: String(formData.get("cardColor") ?? "green"),
    subCategory: String(formData.get("subCategory") ?? "Tutorial").trim(),
    keywords: String(formData.get("keywords") ?? "").trim(),
    faqs: JSON.stringify(parseFaqs(String(formData.get("faqs") ?? "[]"))),
  };

  // Optional scheduled publish date (datetime-local). A future date means the
  // post is "scheduled": the public API only returns posts whose publishedAt
  // has passed, so it goes live automatically — no cron required.
  const publishDateRaw = String(formData.get("publishDate") ?? "").trim();
  const parsedDate = publishDateRaw ? new Date(publishDateRaw) : null;
  const validDate =
    parsedDate && !isNaN(parsedDate.getTime()) ? parsedDate : null;

  // Existing post: verify ownership.
  const existing = postId
    ? await prisma.post.findFirst({ where: { id: postId, siteId: site.id } })
    : null;

  const slugInput = String(formData.get("slug") ?? "").trim() || title;

  // Resolve status + publishedAt from the button that was pressed.
  let status = existing?.status ?? "draft";
  let publishedAt = existing?.publishedAt ?? null;
  if (intent === "publish") {
    status = "published";
    publishedAt = validDate ?? publishedAt ?? new Date();
  } else if (intent === "unpublish") {
    status = "draft";
  } else if (status === "published" && validDate) {
    // Re-saving a live/scheduled post with a new date reschedules it.
    publishedAt = validDate;
  }

  if (existing) {
    const slug =
      slugify(slugInput) === existing.slug
        ? existing.slug
        : await uniqueSlug(site.id, slugInput, existing.id);
    const updated = await prisma.post.update({
      where: { id: existing.id },
      data: { ...data, slug, status, publishedAt },
    });
    triggerWebhook(site.id, "post.saved", updated);
    revalidatePath(`/dashboard/sites/${site.id}`);
    const scheduled =
      status === "published" && !!publishedAt && publishedAt.getTime() > Date.now();
    return {
      ok: true,
      message:
        intent === "unpublish"
          ? "Unpublished — hidden from connected sites."
          : scheduled
          ? `Scheduled for ${publishedAt!.toLocaleString()} — it will go live automatically.`
          : intent === "publish"
          ? "Published — it's now live on connected sites."
          : "Saved.",
    };
  }

  const slug = await uniqueSlug(site.id, slugInput);
  const created = await prisma.post.create({
    data: { ...data, slug, status, publishedAt, siteId: site.id },
  });
  triggerWebhook(site.id, "post.saved", created);
  revalidatePath(`/dashboard/sites/${site.id}`);
  redirect(`/dashboard/sites/${site.id}/posts/${created.id}`);
}

export async function deletePostAction(formData: FormData) {
  const account = await requireAccount();
  const postId = String(formData.get("postId") ?? "");
  const post = await prisma.post.findFirst({
    where: { id: postId },
    include: { site: { select: { userId: true, id: true } } },
  });
  if (
    !post ||
    post.site.userId !== account.ownerId ||
    !accountCan(account, "manage_posts")
  )
    redirect("/dashboard");

  await prisma.post.delete({ where: { id: post.id } });
  triggerWebhook(post.site.id, "post.deleted", post);
  revalidatePath(`/dashboard/sites/${post.site.id}`);
  redirect(`/dashboard/sites/${post.site.id}`);
}

/* ------------------------------ Super admin ------------------------------- */

export async function adminDeleteSiteAction(formData: FormData) {
  await requireSuperAdmin();
  const siteId = String(formData.get("siteId") ?? "");
  const ownerId = String(formData.get("userId") ?? "");
  await prisma.site.deleteMany({ where: { id: siteId } });
  revalidatePath("/admin");
  if (ownerId) revalidatePath(`/admin/users/${ownerId}`);
}

export async function adminDeleteUserAction(formData: FormData) {
  await requireSuperAdmin();
  const userId = String(formData.get("userId") ?? "");
  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  // Never delete another super-admin — prevents accidental platform lockout.
  let deleted = false;
  if (target && target.role !== "superadmin") {
    // Invitations this user sent as a workspace owner reference ownerId as a
    // plain column (no cascade), so clear them explicitly first.
    await prisma.invitation.deleteMany({ where: { ownerId: userId } });
    await prisma.user.delete({ where: { id: userId } });
    deleted = true;
  }
  revalidatePath("/admin");
  // The detail page for a deleted user no longer exists — send the admin back
  // to the overview. (When called from the overview this simply reloads it.)
  if (deleted) redirect("/admin");
}

/* -------------------- Super admin: suspend + impersonate ------------------ */

export async function adminSetUserStatusAction(formData: FormData) {
  const admin = await requireSuperAdmin();
  const userId = String(formData.get("userId") ?? "");
  const status = String(formData.get("status") ?? "") === "suspended" ? "suspended" : "active";

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  // Never suspend another super-admin or yourself.
  if (target && target.role !== "superadmin" && userId !== admin.id) {
    await prisma.user.update({ where: { id: userId }, data: { status } });
  }
  revalidatePath("/admin");
  revalidatePath(`/admin/users/${userId}`);
}

/** Super admin sets (or resets) a client's login password directly. */
export async function adminSetPasswordAction(formData: FormData) {
  const admin = await requireSuperAdmin();
  const userId = String(formData.get("userId") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");

  const target = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (target && target.role !== "superadmin" && userId !== admin.id && newPassword.length >= 8) {
    await prisma.user.update({ where: { id: userId }, data: { password: await hashPassword(newPassword) } });
  }
  revalidatePath(`/admin/users/${userId}`);
}

/** Super admin assigns/updates a user's subscription plan + billing cycle. */
export async function adminSetUserPlanAction(formData: FormData) {
  await requireSuperAdmin();
  const userId = String(formData.get("userId") ?? "");
  const planRaw = String(formData.get("plan") ?? "basic");
  const cycleRaw = String(formData.get("billingCycle") ?? "monthly");
  const expiresRaw = String(formData.get("planExpiresAt") ?? "").trim();

  const plan = isPlanTier(planRaw) ? planRaw : "basic";
  const billingCycle = isBillingCycle(cycleRaw) ? cycleRaw : "monthly";
  const parsedExpiry = expiresRaw ? new Date(expiresRaw) : null;
  const planExpiresAt =
    parsedExpiry && !isNaN(parsedExpiry.getTime()) ? parsedExpiry : null;

  await prisma.user.update({
    where: { id: userId },
    data: { plan, billingCycle, planExpiresAt },
  });
  revalidatePath("/admin");
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/dashboard");
}

/**
 * Values-based variant for the inline plan dropdowns in the admin table. Called
 * directly (not via a <form>), so React 19's post-submit form reset can't fight
 * the controlled selects. Leaves planExpiresAt untouched.
 */
export async function adminSetUserPlanValues(
  userId: string,
  planRaw: string,
  cycleRaw: string
) {
  await requireSuperAdmin();
  const plan = isPlanTier(planRaw) ? planRaw : "basic";
  const billingCycle = isBillingCycle(cycleRaw) ? cycleRaw : "monthly";
  await prisma.user.update({
    where: { id: userId },
    data: { plan, billingCycle },
  });
  revalidatePath("/admin");
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/dashboard");
}

/** Super admin steps INTO a user's account to see exactly what they see. */
export async function adminImpersonateAction(formData: FormData) {
  const admin = await requireSuperAdmin();
  const userId = String(formData.get("userId") ?? "");
  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true },
  });
  if (!target || target.role === "superadmin" || target.id === admin.id) {
    redirect("/admin");
  }
  await createSession(target.id, admin.id);
  redirect("/dashboard");
}

/** Exit impersonation and return to the real super-admin account. */
export async function stopImpersonationAction() {
  const session = await getSession();
  const adminId = session?.impersonatorId;
  if (!adminId) redirect("/dashboard");

  const admin = await prisma.user.findUnique({
    where: { id: adminId },
    select: { id: true, role: true },
  });
  if (!admin || admin.role !== "superadmin") {
    await destroySession();
    redirect("/login");
  }
  await createSession(admin.id);
  redirect("/admin");
}

/* ----------------------------- Team management ---------------------------- */

const INVITE_TTL_DAYS = 7;

export async function inviteMemberAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const account = await requireAccount();
  if (!accountCan(account, "manage_team"))
    return { error: "You don't have permission to invite members." };

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const roleRaw = String(formData.get("role") ?? "developer");
  const role: AssignableRole = isAssignableRole(roleRaw) ? roleRaw : "developer";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { error: "Enter a valid email address.", email };

  // The owner is the workspace they administer.
  if (email === account.user.email.toLowerCase())
    return { error: "That's your own email.", email };

  // Already an active member of this workspace?
  const existingMember = await prisma.membership.findFirst({
    where: { ownerId: account.ownerId, member: { email } },
    select: { id: true },
  });
  if (existingMember)
    return { error: "That person is already on your team.", email };

  // Refresh any prior pending invite for the same email instead of stacking.
  await prisma.invitation.deleteMany({
    where: { ownerId: account.ownerId, email, status: "pending" },
  });

  const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000);
  await prisma.invitation.create({
    data: {
      ownerId: account.ownerId,
      email,
      role,
      token: randomBytes(24).toString("hex"),
      invitedById: account.user.id,
      expiresAt,
    },
  });

  revalidatePath("/dashboard/team");
  return { ok: true, message: `Invitation ready for ${email}.` };
}

export async function revokeInviteAction(formData: FormData) {
  const account = await requireAccount();
  if (!accountCan(account, "manage_team")) redirect("/dashboard");
  const inviteId = String(formData.get("inviteId") ?? "");
  await prisma.invitation.deleteMany({
    where: { id: inviteId, ownerId: account.ownerId },
  });
  revalidatePath("/dashboard/team");
}

export async function changeMemberRoleAction(formData: FormData) {
  const account = await requireAccount();
  if (!accountCan(account, "manage_team")) redirect("/dashboard");
  const membershipId = String(formData.get("membershipId") ?? "");
  const roleRaw = String(formData.get("role") ?? "developer");
  const role: AssignableRole = isAssignableRole(roleRaw) ? roleRaw : "developer";
  await prisma.membership.updateMany({
    where: { id: membershipId, ownerId: account.ownerId },
    data: { role },
  });
  revalidatePath("/dashboard/team");
}

export async function setMemberStatusAction(formData: FormData) {
  const account = await requireAccount();
  if (!accountCan(account, "manage_team")) redirect("/dashboard");
  const membershipId = String(formData.get("membershipId") ?? "");
  const status =
    String(formData.get("status") ?? "") === "suspended" ? "suspended" : "active";
  await prisma.membership.updateMany({
    where: { id: membershipId, ownerId: account.ownerId },
    data: { status },
  });
  revalidatePath("/dashboard/team");
}

export async function removeMemberAction(formData: FormData) {
  const account = await requireAccount();
  if (!accountCan(account, "manage_team")) redirect("/dashboard");
  const membershipId = String(formData.get("membershipId") ?? "");
  await prisma.membership.deleteMany({
    where: { id: membershipId, ownerId: account.ownerId },
  });
  revalidatePath("/dashboard/team");
}

/**
 * Accept an invitation. The user must already be signed in (the invite page
 * routes anonymous visitors through login/signup first). Returns a FormState
 * error on failure, or redirects into the dashboard on success.
 */
export async function acceptInviteAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const user = await requireUser();
  const token = String(formData.get("token") ?? "");

  const invite = await prisma.invitation.findUnique({ where: { token } });
  if (!invite || invite.status !== "pending")
    return { error: "This invitation is no longer valid." };
  if (invite.expiresAt.getTime() < Date.now())
    return { error: "This invitation has expired." };
  if (invite.ownerId === user.id)
    return { error: "You can't join your own workspace." };

  const existing = await prisma.membership.findUnique({
    where: { userId: user.id },
  });
  if (existing && existing.ownerId !== invite.ownerId)
    return {
      error:
        "You're already part of another workspace. Leave it before joining a new one.",
    };

  const role: AssignableRole = isAssignableRole(invite.role)
    ? invite.role
    : "developer";

  await prisma.$transaction([
    prisma.membership.upsert({
      where: { userId: user.id },
      create: { ownerId: invite.ownerId, userId: user.id, role, status: "active" },
      update: { ownerId: invite.ownerId, role, status: "active" },
    }),
    prisma.invitation.update({
      where: { id: invite.id },
      data: { status: "accepted" },
    }),
  ]);

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/team");
  redirect("/dashboard");
}

/** Leave a workspace you're a member of (members remove themselves). */
export async function leaveWorkspaceAction() {
  const account = await requireAccount();
  if (!account.isMember) redirect("/dashboard");
  await prisma.membership.deleteMany({ where: { userId: account.user.id } });
  revalidatePath("/dashboard");
  redirect("/dashboard");
}

/* ------------------------------- Support ---------------------------------- */

const SUPPORT_CATEGORIES = ["question", "bug", "billing", "other"];

export async function createSupportRequestAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const user = await requireUser();
  const subject = String(formData.get("subject") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  let category = String(formData.get("category") ?? "question");
  if (!SUPPORT_CATEGORIES.includes(category)) category = "question";

  if (!subject) return { error: "Add a subject." };
  if (message.length < 10)
    return { error: "Describe the issue in a little more detail." };

  await prisma.supportRequest.create({
    data: { userId: user.id, subject, message, category },
  });
  revalidatePath("/dashboard/support");
  revalidatePath("/admin/support");
  return { ok: true, message: "Sent — we'll get back to you here." };
}

export async function adminRespondSupportAction(formData: FormData) {
  await requireSuperAdmin();
  const id = String(formData.get("id") ?? "");
  const response = String(formData.get("response") ?? "").trim();
  await prisma.supportRequest.update({
    where: { id },
    data: {
      response: response || null,
      status: response ? "resolved" : "in_progress",
    },
  });
  revalidatePath("/admin/support");
  revalidatePath("/dashboard/support");
}

export async function adminSetSupportStatusAction(formData: FormData) {
  await requireSuperAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "open");
  const allowed = ["open", "in_progress", "resolved"];
  await prisma.supportRequest.update({
    where: { id },
    data: { status: allowed.includes(status) ? status : "open" },
  });
  revalidatePath("/admin/support");
  revalidatePath("/dashboard/support");
}

/**
 * Save the exact URL where the customer publishes their content (their blog /
 * articles / knowledge-hub page). This is the canonical Public blog URL and
 * drives the base path used by every integration snippet + the verifier.
 */
export async function setSiteBlogUrl(siteId: string, urlRaw: string) {
  const account = await requireAccount();
  if (!accountCan(account, "manage_integration"))
    return { ok: false, error: "You don't have permission to change this." };

  const url = urlRaw.trim().replace(/\/+$/, "");
  if (url && !/^https?:\/\/[^\s.]+\.[^\s]+/i.test(url))
    return { ok: false, error: "Enter a full URL, e.g. https://yoursite.com/knowledge-hub" };

  await prisma.site.updateMany({
    where: { id: siteId, userId: account.ownerId },
    data: { blogBaseUrl: url || null },
  });
  revalidatePath(`/dashboard/sites/${siteId}`);
  return { ok: true };
}

/**
 * Fetch the customer's site and guess what it's built with, so the wizard can
 * recommend the integration method that fits their stack.
 */
export async function detectSiteStackAction(siteId: string, urlString: string) {
  const account = await requireAccount();
  if (!accountCan(account, "manage_integration"))
    return { ok: false as const, error: "You don't have permission." };
  const site = await prisma.site.findFirst({
    where: { id: siteId, userId: account.ownerId },
    select: { id: true },
  });
  if (!site) return { ok: false as const, error: "Site not found." };

  let target = urlString.trim();
  if (!target) return { ok: false as const, error: "No URL to check." };
  if (!/^https?:\/\//i.test(target)) target = "https://" + target;

  try {
    const res = await fetch(target, {
      headers: { "User-Agent": "EmbedCMS-Detector/1.0" },
      signal: AbortSignal.timeout(8000),
      redirect: "follow",
    });
    const html = res.ok ? (await res.text()).slice(0, 200_000) : "";
    const headersLower: Record<string, string> = {};
    res.headers.forEach((v, k) => {
      headersLower[k.toLowerCase()] = v.toLowerCase();
    });
    const det = detectStack(headersLower, html);
    return { ok: true as const, ...det };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      ok: false as const,
      error:
        msg.includes("timeout") || msg.includes("abort")
          ? "Timed out reaching the site. Make sure the URL is public."
          : `Couldn't reach the site — ${msg}`,
    };
  }
}

export async function verifySiteConnectionAction(siteId: string, urlString: string) {
  const account = await requireAccount();
  if (!accountCan(account, "manage_integration")) {
    return { ok: false, error: "You don't have permission to verify this site." };
  }
  const site = await prisma.site.findFirst({
    where: { id: siteId, userId: account.ownerId },
  });
  if (!site) {
    return { ok: false, error: "Site not found or unauthorized." };
  }

  if (!urlString) {
    return { ok: false, error: "Please enter a valid website URL." };
  }

  let targetUrl = urlString.trim();
  if (!/^https?:\/\//i.test(targetUrl)) {
    targetUrl = "https://" + targetUrl;
  }
  // Remove trailing slash for consistent path joining
  targetUrl = targetUrl.replace(/\/+$/, "");

  // The path the customer serves their blog from (e.g. "/knowledge-hub"),
  // derived from their Public blog URL. Default "/blog".
  const basePath = blogPathFromUrl(site.blogBaseUrl);

  const markVerified = async (verified: boolean) => {
    await prisma.site.update({
      where: { id: site.id },
      data: { verified },
    });
    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/sites/${site.id}`);
  };

  try {
    // Check 1: JS Widget — look for embed.js + public key on the main page
    const mainRes = await fetch(targetUrl, {
      headers: { "User-Agent": "EmbedCMS-Connection-Verifier/1.0" },
      signal: AbortSignal.timeout(8000),
      redirect: "follow",
    });

    let widgetDetected = false;
    let proxyDetected = false;

    if (mainRes.ok) {
      const html = await mainRes.text();
      const hasScript = html.includes("embed.js") || html.includes("/embed.js");
      const hasKey = html.includes(site.publicKey);
      widgetDetected = hasScript && hasKey;
    }

    // Check 2: Reverse Proxy / SSR — try the customer's own blog path (from
    // their Public blog URL), then /blog as a fallback, and look for
    // EmbedCMS-rendered content.
    if (!widgetDetected) {
      const candidatePaths = Array.from(new Set([basePath, "/blog"]));
      for (const p of candidatePaths) {
        try {
          const blogRes = await fetch(`${targetUrl}${p}`, {
            headers: { "User-Agent": "EmbedCMS-Connection-Verifier/1.0" },
            signal: AbortSignal.timeout(8000),
            redirect: "follow",
          });
          if (blogRes.ok) {
            const blogHtml = await blogRes.text();
            // Our hosted blog pages include the site name, embed-cms
            // identifiers, or the publicKey.
            if (
              blogHtml.includes(site.publicKey) ||
              blogHtml.includes("embedcms") ||
              blogHtml.includes("EmbedCMS") ||
              blogHtml.includes(site.name)
            ) {
              proxyDetected = true;
              break;
            }
          }
        } catch {
          // that path not reachable — try the next candidate
        }
      }
    }

    if (widgetDetected || proxyDetected) {
      await markVerified(true);
      const method = widgetDetected ? "JavaScript Widget" : "Reverse Proxy";
      return {
        ok: true,
        message: `✅ Verified! EmbedCMS detected via ${method} on your website.`,
      };
    }

    // Neither method detected
    await markVerified(false);

    if (!mainRes.ok) {
      return {
        ok: false,
        error: `Your website returned HTTP ${mainRes.status}. Make sure "${targetUrl}" is publicly accessible and not behind authentication.`,
      };
    }

    return {
      ok: false,
      error: `EmbedCMS was not detected on "${targetUrl}" or "${targetUrl}${basePath}". Choose one of the integration methods below to connect your website.`,
    };
  } catch (err) {
    try { await markVerified(false); } catch { /* ignore */ }
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("timeout") || msg.includes("abort")) {
      return { ok: false, error: `Connection timed out trying to reach "${targetUrl}". Make sure the URL is correct and publicly accessible.` };
    }
    return { ok: false, error: `Failed to connect to "${targetUrl}" — ${msg}` };
  }
}
