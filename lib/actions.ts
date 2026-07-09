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
  requireUser,
  requireSuperAdmin,
} from "./auth";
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
  redirect("/dashboard");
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
  await createSession(user.id);
  redirect("/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

/* --------------------------------- Sites ---------------------------------- */

export async function createSiteAction(formData: FormData) {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "").trim() || "Untitled site";
  const domain = String(formData.get("domain") ?? "").trim() || null;

  const site = await prisma.site.create({
    data: { name, domain, publicKey: generatePublicKey(), userId: user.id },
  });
  revalidatePath("/dashboard");
  redirect(`/dashboard/sites/${site.id}`);
}

export async function updateSiteAction(formData: FormData) {
  const user = await requireUser();
  const siteId = String(formData.get("siteId") ?? "");
  const site = await prisma.site.findFirst({
    where: { id: siteId, userId: user.id },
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

  const blogBaseUrl =
    String(formData.get("blogBaseUrl") ?? "").trim().replace(/\/+$/, "") || null;
  const webhookUrl = String(formData.get("webhookUrl") ?? "").trim() || null;

  try {
    await prisma.site.update({
      where: { id: site.id },
      data: {
        name: String(formData.get("name") ?? site.name).trim() || site.name,
        domain: String(formData.get("domain") ?? "").trim() || null,
        customDomain,
        blogBaseUrl,
        webhookUrl,
        themeColor: String(formData.get("themeColor") ?? site.themeColor),
      },
    });
  } catch {
    // A unique-constraint clash on customDomain (already used by another site)
    // — save everything except that domain so the form doesn't hard-fail.
    await prisma.site.update({
      where: { id: site.id },
      data: {
        name: String(formData.get("name") ?? site.name).trim() || site.name,
        domain: String(formData.get("domain") ?? "").trim() || null,
        blogBaseUrl,
        webhookUrl,
        themeColor: String(formData.get("themeColor") ?? site.themeColor),
      },
    });
  }
  revalidatePath(`/dashboard/sites/${site.id}`);
}

export async function deleteSiteAction(formData: FormData) {
  const user = await requireUser();
  const siteId = String(formData.get("siteId") ?? "");
  await prisma.site.deleteMany({ where: { id: siteId, userId: user.id } });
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
  const user = await requireUser();
  const siteId = String(formData.get("siteId") ?? "");
  const postId = String(formData.get("postId") ?? "");
  const intent = String(formData.get("intent") ?? "save"); // save | publish | unpublish

  const site = await prisma.site.findFirst({
    where: { id: siteId, userId: user.id },
    select: { id: true },
  });
  if (!site) return { error: "Site not found." };

  const title = String(formData.get("title") ?? "").trim();
  if (!title) return { error: "A title is required." };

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
  const user = await requireUser();
  const postId = String(formData.get("postId") ?? "");
  const post = await prisma.post.findFirst({
    where: { id: postId },
    include: { site: { select: { userId: true, id: true } } },
  });
  if (!post || post.site.userId !== user.id) redirect("/dashboard");

  await prisma.post.delete({ where: { id: post.id } });
  triggerWebhook(post.site.id, "post.deleted", post);
  revalidatePath(`/dashboard/sites/${post.site.id}`);
  redirect(`/dashboard/sites/${post.site.id}`);
}

/* ------------------------------ Super admin ------------------------------- */

export async function adminDeleteSiteAction(formData: FormData) {
  await requireSuperAdmin();
  const siteId = String(formData.get("siteId") ?? "");
  await prisma.site.deleteMany({ where: { id: siteId } });
  revalidatePath("/admin");
}

export async function adminDeleteUserAction(formData: FormData) {
  await requireSuperAdmin();
  const userId = String(formData.get("userId") ?? "");
  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  // Never delete another super-admin — prevents accidental platform lockout.
  if (target && target.role !== "superadmin") {
    await prisma.user.delete({ where: { id: userId } });
  }
  revalidatePath("/admin");
}

export async function verifySiteConnectionAction(siteId: string, urlString: string) {
  const user = await requireUser();
  const site = await prisma.site.findFirst({
    where: { id: siteId, userId: user.id },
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

    // Check 2: Reverse Proxy — try /blog and look for EmbedCMS-rendered content
    if (!widgetDetected) {
      try {
        const blogRes = await fetch(`${targetUrl}/blog`, {
          headers: { "User-Agent": "EmbedCMS-Connection-Verifier/1.0" },
          signal: AbortSignal.timeout(8000),
          redirect: "follow",
        });
        if (blogRes.ok) {
          const blogHtml = await blogRes.text();
          // Our hosted blog pages include site name, embed-cms identifiers, or the publicKey
          proxyDetected =
            blogHtml.includes(site.publicKey) ||
            blogHtml.includes("embedcms") ||
            blogHtml.includes("EmbedCMS") ||
            blogHtml.includes(site.name);
        }
      } catch {
        // /blog path not available, that's fine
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
      error: `EmbedCMS was not detected on "${targetUrl}" or "${targetUrl}/blog". Choose one of the integration methods below to connect your website.`,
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
