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
  return new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function metaLine(p: { publishedAt: Date | null; readingTime: number }): string {
  const parts: string[] = [];
  if (p.publishedAt) parts.push(fmtDate(p.publishedAt));
  parts.push(`${p.readingTime} min read`);
  return parts.join("  ·  ");
}

function initials(name: string): string {
  return name.split(/\s+/).map((s) => s[0]).filter(Boolean).slice(0, 2).join("").toUpperCase() || "•";
}

function href(basePath: string, slug: string) {
  return `${basePath}/${slug}`.replace(/([^:])\/{2,}/g, "$1/");
}

/** Header brand: the uploaded logo when set, otherwise the site name. */
function Brand({ site, href: to }: { site: BlogSite; href: string }) {
  return (
    <a className="hb-brand" href={to}>
      {site.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="hb-logo" src={site.logo} alt={site.name} />
      ) : (
        site.name
      )}
    </a>
  );
}

/** Self-contained CSS so the page looks polished on any host (proxy or direct). */
function Style({ accent }: { accent: string }) {
  const css = `
.hb{--a:${accent};--ink:#111418;--body:#3a4150;--muted:#7a828f;--line:#eaecef;--soft:#f6f7f9;
  --sans:ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  --serif:ui-serif,"Iowan Old Style",Georgia,Cambria,"Times New Roman",serif;
  font-family:var(--sans);color:var(--body);line-height:1.7;background:#fff;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
.hb *{box-sizing:border-box}
.hb a{color:inherit;text-decoration:none}
.hb-wrap{max-width:1120px;margin:0 auto;padding:0 clamp(20px,5vw,40px)}
.hb-read{max-width:720px;margin:0 auto}

/* Header */
.hb-head{border-bottom:1px solid var(--line)}
.hb-head .hb-wrap{display:flex;align-items:center;justify-content:space-between;height:68px}
.hb-brand{font-family:var(--serif);font-weight:700;font-size:21px;letter-spacing:-.01em;color:var(--ink);display:inline-flex;align-items:center}
.hb-logo{height:32px;width:auto;max-width:200px;object-fit:contain;display:block}
.hb-nav{color:var(--muted);font-size:14px;font-weight:500;transition:color .15s}
.hb-nav:hover{color:var(--a)}

/* Index lead */
.hb-lead{padding:clamp(40px,7vw,72px) 0 clamp(28px,4vw,44px)}
.hb-kicker{display:inline-block;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--a);margin-bottom:14px}
.hb-lead h1{font-family:var(--serif);font-size:clamp(34px,6vw,56px);line-height:1.04;letter-spacing:-.025em;font-weight:700;color:var(--ink);margin:0 0 14px;text-wrap:balance}
.hb-lead p{font-size:clamp(16px,2vw,19px);color:var(--muted);margin:0;max-width:560px}

/* Featured */
.hb-feat{display:grid;grid-template-columns:1.1fr .9fr;gap:clamp(24px,4vw,48px);align-items:center;padding-bottom:clamp(36px,5vw,56px);margin-bottom:clamp(36px,5vw,56px);border-bottom:1px solid var(--line)}
.hb-feat-media{position:relative;aspect-ratio:16/11;border-radius:18px;overflow:hidden;background:var(--soft)}
.hb-feat-title{font-family:var(--serif);font-size:clamp(26px,3.4vw,40px);line-height:1.08;letter-spacing:-.02em;font-weight:700;color:var(--ink);margin:14px 0 12px;text-wrap:balance}
.hb-feat-exc{font-size:17px;color:var(--body);margin:0 0 18px;max-width:52ch}
.hb-feat-more{display:inline-flex;align-items:center;gap:7px;font-weight:600;font-size:15px;color:var(--a)}
.hb-feat-more span{transition:transform .18s cubic-bezier(.2,.7,.3,1)}
.hb-feat:hover .hb-feat-more span{transform:translateX(4px)}

/* Grid + cards */
.hb-secttl{font-family:var(--serif);font-size:22px;font-weight:700;letter-spacing:-.01em;color:var(--ink);margin:0 0 20px}
.hb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:clamp(22px,3vw,32px);padding-bottom:8px}
.hb-card{display:flex;flex-direction:column}
.hb-media{position:relative;aspect-ratio:16/10;border-radius:14px;overflow:hidden;background:var(--soft)}
.hb-img{position:absolute;inset:0;background-size:cover;background-position:center;transition:transform .4s cubic-bezier(.2,.7,.3,1)}
.hb-card:hover .hb-img,.hb-feat:hover .hb-img{transform:scale(1.04)}
.hb-ph{position:absolute;inset:0;display:flex;align-items:flex-end;padding:18px;background:linear-gradient(135deg,color-mix(in srgb,var(--a) 20%,#fff),color-mix(in srgb,var(--a) 7%,#fff))}
.hb-ph span{font-family:var(--serif);font-size:19px;font-weight:700;color:color-mix(in srgb,var(--a) 78%,#111);opacity:.9;line-height:1.2}
.hb-tag{position:absolute;top:12px;left:12px;z-index:1;font-size:11.5px;font-weight:700;letter-spacing:.02em;color:#fff;background:rgba(17,20,24,.72);backdrop-filter:blur(4px);padding:4px 10px;border-radius:999px;text-transform:capitalize}
.hb-cbody{padding:16px 2px 0;display:flex;flex-direction:column;gap:8px}
.hb-ctitle{font-family:var(--serif);font-size:20px;font-weight:700;letter-spacing:-.01em;line-height:1.28;margin:0;color:var(--ink);transition:color .15s}
.hb-card:hover .hb-ctitle{color:var(--a)}
.hb-cexc{margin:0;font-size:14.5px;color:var(--muted);line-height:1.55;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.hb-cmeta{margin-top:2px;font-size:12.5px;font-weight:500;color:var(--muted);letter-spacing:.01em}

.hb-empty{padding:96px 0;text-align:center;color:var(--muted)}

/* Article */
.hb-article{padding:clamp(32px,5vw,56px) 0 24px}
.hb-back{display:inline-flex;align-items:center;gap:6px;margin-bottom:22px;color:var(--muted);font-size:14px;font-weight:500;transition:color .15s}
.hb-back:hover{color:var(--a)}
.hb-eyebrow{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--a)}
.hb-title{font-family:var(--serif);font-size:clamp(32px,5vw,52px);font-weight:700;line-height:1.06;letter-spacing:-.025em;color:var(--ink);margin:14px 0 20px;text-wrap:balance}
.hb-byline{display:flex;align-items:center;gap:12px;margin-bottom:26px}
.hb-avatar{width:40px;height:40px;border-radius:999px;background:color-mix(in srgb,var(--a) 16%,#fff);color:color-mix(in srgb,var(--a) 80%,#111);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;flex-shrink:0}
.hb-byname{font-weight:600;color:var(--ink);font-size:14.5px;line-height:1.3}
.hb-bymeta{color:var(--muted);font-size:13px}
.hb-cover{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:18px;margin:8px 0 32px;background:var(--soft)}
.hb-chips{display:flex;flex-wrap:wrap;gap:8px;margin:28px 0 0}
.hb-chip{font-size:12.5px;font-weight:500;color:var(--body);background:var(--soft);border:1px solid var(--line);border-radius:999px;padding:4px 12px}

/* Prose */
.hb-content{font-size:18px;line-height:1.8;color:var(--body)}
.hb-content>*:first-child{margin-top:0}
.hb-content h1,.hb-content h2,.hb-content h3{font-family:var(--serif);font-weight:700;letter-spacing:-.015em;line-height:1.25;color:var(--ink);margin:1.7em 0 .6em}
.hb-content h1{font-size:1.7em}.hb-content h2{font-size:1.42em}.hb-content h3{font-size:1.18em}
.hb-content p,.hb-content ul,.hb-content ol,.hb-content blockquote,.hb-content pre{margin:1.05em 0}
.hb-content ul{list-style:disc;padding-left:1.4em}.hb-content ol{list-style:decimal;padding-left:1.4em}
.hb-content li{margin:.4em 0}
.hb-content a{color:var(--a);text-decoration:underline;text-underline-offset:2px;text-decoration-thickness:1px}
.hb-content img{max-width:100%;height:auto;border-radius:12px;margin:1.6em 0}
.hb-content blockquote{border-left:3px solid var(--a);padding:2px 0 2px 20px;margin-left:0;color:var(--ink);font-family:var(--serif);font-size:1.15em;font-style:italic}
.hb-content pre{background:#0f1216;color:#e6e8ec;padding:18px 20px;border-radius:12px;overflow-x:auto;font-size:.86em;line-height:1.6}
.hb-content :not(pre)>code{background:var(--soft);border:1px solid var(--line);padding:.12em .4em;border-radius:5px;font-size:.88em}

/* FAQs */
.hb-faqs{margin-top:48px;border-top:1px solid var(--line);padding-top:32px}
.hb-faqs h2{font-family:var(--serif);font-size:24px;font-weight:700;margin:0 0 16px;color:var(--ink)}
.hb-faq{border:1px solid var(--line);border-radius:14px;background:#fff;margin:10px 0;overflow:hidden;transition:border-color .15s}
.hb-faq[open]{border-color:color-mix(in srgb,var(--a) 40%,var(--line))}
.hb-faq summary{cursor:pointer;font-weight:600;color:var(--ink);padding:16px 18px;list-style:none;display:flex;justify-content:space-between;gap:12px;align-items:center}
.hb-faq summary::-webkit-details-marker{display:none}
.hb-faq summary::after{content:"+";color:var(--a);font-size:20px;font-weight:400;line-height:1}
.hb-faq[open] summary::after{content:"−"}
.hb-faq p{color:var(--body);margin:0;padding:0 18px 18px}

/* Related + footer */
.hb-related{margin-top:56px;padding-top:36px;border-top:1px solid var(--line)}
.hb-related h2{font-family:var(--serif);font-size:22px;font-weight:700;margin:0 0 22px;color:var(--ink)}
.hb-foot{border-top:1px solid var(--line);margin-top:64px}
.hb-foot .hb-wrap{padding-top:26px;padding-bottom:40px;color:var(--muted);font-size:13.5px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}

@media (max-width:760px){
  .hb-feat{grid-template-columns:1fr;gap:20px}
  .hb-feat-media{order:-1}
}
@media (prefers-reduced-motion:reduce){
  .hb *{transition:none!important}
  .hb-card:hover .hb-img,.hb-feat:hover .hb-img{transform:none}
}
`;
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}

function Media({ p, feature = false }: { p: BlogListItem; feature?: boolean }) {
  return (
    <span className={feature ? "hb-feat-media" : "hb-media"}>
      <span className="hb-tag">{TYPE_LABELS[p.type] ?? p.type}</span>
      {p.coverImage ? (
        <span className="hb-img" style={{ backgroundImage: `url('${p.coverImage.replace(/'/g, "%27")}')` }} />
      ) : (
        <span className="hb-ph">
          <span>{p.title}</span>
        </span>
      )}
    </span>
  );
}

function Card({ p, basePath }: { p: BlogListItem; basePath: string }) {
  return (
    <Link className="hb-card" href={href(basePath, p.slug)}>
      <Media p={p} />
      <span className="hb-cbody">
        <h3 className="hb-ctitle">{p.title}</h3>
        {p.excerpt && <span className="hb-cexc">{p.excerpt}</span>}
        <span className="hb-cmeta">{metaLine(p)}</span>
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
  const [featured, ...rest] = posts;
  return (
    <div className="hb">
      <Style accent={site.themeColor} />
      <header className="hb-head">
        <div className="hb-wrap">
          <Brand site={site} href={homeHref} />
          <a className="hb-nav" href={homeHref}>Home</a>
        </div>
      </header>

      <div className="hb-wrap">
        <div className="hb-lead">
          <span className="hb-kicker">The {site.name} Blog</span>
          <h1>Ideas, guides &amp; updates</h1>
          <p>Practical writing and the occasional deep dive from the {site.name} team.</p>
        </div>

        {posts.length === 0 ? (
          <div className="hb-empty">No posts published yet — check back soon.</div>
        ) : (
          <>
            {featured && (
              <Link className="hb-feat" href={href(basePath, featured.slug)}>
                <Media p={featured} feature />
                <span>
                  <span className="hb-eyebrow">{TYPE_LABELS[featured.type] ?? featured.type}</span>
                  <h2 className="hb-feat-title">{featured.title}</h2>
                  {featured.excerpt && <p className="hb-feat-exc">{featured.excerpt}</p>}
                  <span className="hb-cmeta">{metaLine(featured)}</span>
                  <span style={{ display: "block", height: 16 }} />
                  <span className="hb-feat-more">Read article <span>→</span></span>
                </span>
              </Link>
            )}

            {rest.length > 0 && (
              <>
                <h2 className="hb-secttl">More articles</h2>
                <div className="hb-grid">
                  {rest.map((p) => (
                    <Card key={p.slug} p={p} basePath={basePath} />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>

      <footer className="hb-foot">
        <div className="hb-wrap">
          <span>© {new Date().getFullYear()} {site.name}</span>
          <span>Published with EmbedCMS</span>
        </div>
      </footer>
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
              acceptedAnswer: { "@type": "Answer", text: faq.a },
            })),
          },
        ]
      : []),
  ];
  const jsonLd = { "@context": "https://schema.org", "@graph": schemas };
  const indexHref = basePath || "/";

  return (
    <div className="hb">
      <Style accent={site.themeColor} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className="hb-head">
        <div className="hb-wrap">
          <Brand site={site} href={indexHref} />
          <a className="hb-nav" href={indexHref}>All posts</a>
        </div>
      </header>

      <div className="hb-wrap">
        <article className="hb-article hb-read">
          <Link className="hb-back" href={indexHref}>← All posts</Link>
          <span className="hb-eyebrow">{TYPE_LABELS[post.type] ?? post.type}</span>
          <h1 className="hb-title">{post.title}</h1>

          <div className="hb-byline">
            <span className="hb-avatar">{initials(site.author)}</span>
            <span>
              <span className="hb-byname" style={{ display: "block" }}>{site.author}</span>
              <span className="hb-bymeta">{metaLine(post)}</span>
            </span>
          </div>

          {post.coverImage && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img className="hb-cover" src={post.coverImage} alt={post.title} />
          )}

          <div className="hb-content" dangerouslySetInnerHTML={{ __html: post.contentHtml }} />

          {post.tags.length > 0 && (
            <div className="hb-chips">
              {post.tags.map((t) => (
                <span key={t} className="hb-chip">#{t}</span>
              ))}
            </div>
          )}

          {post.faqs.length > 0 && (
            <section className="hb-faqs" aria-labelledby="hb-faqs-title">
              <h2 id="hb-faqs-title">Frequently asked questions</h2>
              {post.faqs.map((faq, index) => (
                <details className="hb-faq" key={`${faq.q}-${index}`}>
                  <summary>{faq.q}</summary>
                  <p>{faq.a}</p>
                </details>
              ))}
            </section>
          )}
        </article>

        {related.length > 0 && (
          <div className="hb-related hb-read">
            <h2>More to read</h2>
            <div className="hb-grid">
              {related.map((p) => (
                <Card key={p.slug} p={p} basePath={basePath} />
              ))}
            </div>
          </div>
        )}
      </div>

      <footer className="hb-foot">
        <div className="hb-wrap">
          <span>© {new Date().getFullYear()} {site.name}</span>
          <span>Published with EmbedCMS</span>
        </div>
      </footer>
    </div>
  );
}
