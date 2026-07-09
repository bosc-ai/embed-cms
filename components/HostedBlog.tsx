import Link from "next/link";
import type { BlogSite, BlogListItem, BlogPost } from "@/lib/blog";

const TYPE_LABELS: Record<string, string> = {
  blog: "Blog",
  article: "Article",
  "case-study": "Case study",
  "help-center": "Help center",
  resource: "Resource",
};

function fmtDate(d: Date | null): string {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function metaLine(p: { publishedAt: Date | null; readingTime: number }, author: string) {
  const parts: string[] = [];
  if (p.publishedAt) parts.push(fmtDate(p.publishedAt));
  parts.push(`${p.readingTime} min read`);
  parts.push(`by ${author}`);
  return parts.join(" · ");
}

function href(basePath: string, slug: string) {
  return `${basePath}/${slug}`.replace(/\/{2,}/g, "/");
}

/** Self-contained CSS so the page looks right on any host. */
function Style({ accent }: { accent: string }) {
  const css = `
.hb{--a:${accent};font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0f172a;line-height:1.65;max-width:1000px;margin:0 auto;padding:0 24px 64px}
.hb a{color:inherit;text-decoration:none}
.hb-head{display:flex;align-items:center;justify-content:space-between;padding:26px 0;border-bottom:1px solid #e5e7eb;margin-bottom:8px}
.hb-brand{font-weight:800;font-size:20px}
.hb-home{color:#64748b;font-size:14px}
.hb-lead{padding:24px 0 8px}
.hb-lead h1{font-size:34px;font-weight:800;margin:0 0 6px}
.hb-lead p{color:#64748b;margin:0}
.hb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:24px;padding:24px 0}
.hb-card{display:flex;flex-direction:column;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;background:#fff;transition:box-shadow .15s,transform .15s,border-color .15s}
.hb-card:hover{box-shadow:0 10px 30px rgba(15,23,42,.10);transform:translateY(-2px);border-color:var(--a)}
.hb-cimg{height:180px;background-size:cover;background-position:center;background:#f1f5f9}
.hb-cbody{padding:18px;display:flex;flex-direction:column;gap:8px}
.hb-tag{align-self:flex-start;font-size:12px;font-weight:600;color:var(--a);background:color-mix(in srgb,var(--a) 12%,#fff);padding:2px 10px;border-radius:999px;text-transform:capitalize}
.hb-ctitle{font-size:19px;font-weight:700;margin:0;line-height:1.3}
.hb-cexc{margin:0;font-size:14px;color:#475569}
.hb-date{font-size:12px;color:#94a3b8;margin-top:auto}
.hb-empty{padding:64px 0;text-align:center;color:#64748b}
.hb-article{max-width:720px;margin:0 auto;padding:24px 0}
.hb-back{display:inline-block;margin-bottom:16px;color:#64748b;font-size:14px}
.hb-title{font-size:38px;font-weight:800;line-height:1.15;margin:12px 0 8px}
.hb-meta{color:#94a3b8;font-size:14px;margin-bottom:16px}
.hb-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 20px}
.hb-chip{font-size:12px;color:#475569;background:#f1f5f9;border-radius:999px;padding:2px 10px}
.hb-cover{width:100%;border-radius:16px;margin:8px 0 24px}
.hb-content{font-size:17px}
.hb-content h1,.hb-content h2,.hb-content h3{font-weight:700;line-height:1.25;margin:1.4em 0 .5em}
.hb-content h1{font-size:1.6em}.hb-content h2{font-size:1.35em}.hb-content h3{font-size:1.15em}
.hb-content p,.hb-content ul,.hb-content ol,.hb-content blockquote,.hb-content pre{margin:.9em 0}
.hb-content ul{list-style:disc;padding-left:1.4em}.hb-content ol{list-style:decimal;padding-left:1.4em}
.hb-content a{color:var(--a);text-decoration:underline}
.hb-content img{max-width:100%;border-radius:8px}
.hb-content blockquote{border-left:3px solid #cbd5e1;padding-left:1rem;color:#475569}
.hb-content pre{background:#0f172a;color:#e2e8f0;padding:1rem;border-radius:8px;overflow-x:auto;font-size:.9em}
.hb-content :not(pre)>code{background:#f1f5f9;padding:.1em .35em;border-radius:4px;font-size:.9em}
.hb-faqs{margin-top:36px;border-top:1px solid #e5e7eb;padding-top:24px}
.hb-faqs h2{font-size:22px;margin:0 0 14px}
.hb-faq{border:1px solid #e5e7eb;border-radius:12px;background:#fff;margin:10px 0;overflow:hidden}
.hb-faq summary{cursor:pointer;font-weight:700;padding:14px 16px;list-style:none}
.hb-faq summary::-webkit-details-marker{display:none}
.hb-faq p{color:#475569;margin:0;padding:0 16px 16px}
.hb-related{margin-top:48px;border-top:1px solid #e5e7eb;padding-top:24px}
.hb-related h2{font-size:20px;margin:0 0 16px}
.hb-foot{border-top:1px solid #e5e7eb;margin-top:40px;padding:24px 0;color:#94a3b8;font-size:13px;text-align:center}
@media (max-width:560px){.hb-title{font-size:28px}.hb-lead h1{font-size:26px}}
`;
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}

function Card({ p, site, basePath }: { p: BlogListItem; site: BlogSite; basePath: string }) {
  return (
    <Link className="hb-card" href={href(basePath, p.slug)}>
      {p.coverImage && (
        <span
          className="hb-cimg"
          style={{ backgroundImage: `url('${p.coverImage.replace(/'/g, "%27")}')` }}
        />
      )}
      <span className="hb-cbody">
        <span className="hb-tag">{TYPE_LABELS[p.type] ?? p.type}</span>
        <h2 className="hb-ctitle">{p.title}</h2>
        {p.excerpt && <span className="hb-cexc">{p.excerpt}</span>}
        <span className="hb-date">{metaLine(p, site.author)}</span>
      </span>
    </Link>
  );
}

export function BlogIndex({
  site,
  posts,
  basePath,
  homeHref = "/",
}: {
  site: BlogSite;
  posts: BlogListItem[];
  basePath: string;
  homeHref?: string;
}) {
  return (
    <div className="hb">
      <Style accent={site.themeColor} />
      <header className="hb-head">
        <a className="hb-brand" href={homeHref}>
          {site.name}
        </a>
      </header>
      <div className="hb-lead">
        <h1>Blog</h1>
        <p>Latest articles, guides and updates.</p>
      </div>
      {posts.length === 0 ? (
        <div className="hb-empty">No posts published yet.</div>
      ) : (
        <div className="hb-grid">
          {posts.map((p) => (
            <Card key={p.slug} p={p} site={site} basePath={basePath} />
          ))}
        </div>
      )}
      <footer className="hb-foot">© {new Date().getFullYear()} {site.name}</footer>
    </div>
  );
}

export function BlogArticle({
  site,
  post,
  related,
  basePath,
  canonicalUrl,
}: {
  site: BlogSite;
  post: BlogPost;
  related: BlogListItem[];
  basePath: string;
  canonicalUrl: string;
}) {
  const schemas = [
    {
      "@type": "Article",
      headline: post.title,
      description: post.metaDescription || post.excerpt || undefined,
      image: post.coverImage || undefined,
      datePublished: post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined,
      dateModified: new Date(post.updatedAt).toISOString(),
      author: { "@type": "Person", name: site.author },
      publisher: { "@type": "Organization", name: site.name },
      mainEntityOfPage: canonicalUrl,
    },
    ...(post.faqs.length
      ? [
          {
            "@type": "FAQPage",
            mainEntity: post.faqs.map((faq) => ({
              "@type": "Question",
              name: faq.q,
              acceptedAnswer: {
                "@type": "Answer",
                text: faq.a,
              },
            })),
          },
        ]
      : []),
  ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": schemas,
  };
  const indexHref = basePath || "/";
  return (
    <div className="hb">
      <Style accent={site.themeColor} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <header className="hb-head">
        <a className="hb-brand" href={indexHref}>
          {site.name}
        </a>
        <a className="hb-home" href={indexHref}>
          ← All posts
        </a>
      </header>
      <article className="hb-article">
        <Link className="hb-back" href={indexHref}>
          ← All posts
        </Link>
        <div>
          <span className="hb-tag">{TYPE_LABELS[post.type] ?? post.type}</span>
        </div>
        <h1 className="hb-title">{post.title}</h1>
        <div className="hb-meta">{metaLine(post, site.author)}</div>
        {post.tags.length > 0 && (
          <div className="hb-chips">
            {post.tags.map((t) => (
              <span key={t} className="hb-chip">
                {t}
              </span>
            ))}
          </div>
        )}
        {post.coverImage && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img className="hb-cover" src={post.coverImage} alt="" />
        )}
        <div className="hb-content" dangerouslySetInnerHTML={{ __html: post.contentHtml }} />

        {post.faqs.length > 0 && (
          <section className="hb-faqs" aria-labelledby="hb-faqs-title">
            <h2 id="hb-faqs-title">FAQs</h2>
            {post.faqs.map((faq, index) => (
              <details className="hb-faq" key={`${faq.q}-${index}`}>
                <summary>{faq.q}</summary>
                <p>{faq.a}</p>
              </details>
            ))}
          </section>
        )}

        {related.length > 0 && (
          <div className="hb-related">
            <h2>More to read</h2>
            <div className="hb-grid">
              {related.map((p) => (
                <Card key={p.slug} p={p} site={site} basePath={basePath} />
              ))}
            </div>
          </div>
        )}
      </article>
      <footer className="hb-foot">© {new Date().getFullYear()} {site.name}</footer>
    </div>
  );
}
