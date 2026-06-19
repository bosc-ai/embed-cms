/*!
 * EmbedCMS embed script
 *
 * GTM-style install — paste once in your <head>:
 *   <script src="https://YOUR_HOST/embed.js" data-site="pub_xxx" data-target="#my-content" defer></script>
 *   <div id="my-content"></div>   ← place this where content should appear in <body>
 *
 * Optional attributes:
 *   data-type="blog"      filter to one content type (blog|article|case-study|resource)
 *   data-param="post"     URL query param used for the single-post route (default: post)
 */
(function () {
  "use strict";

  var script = document.currentScript;
  if (!script) {
    // Fallback for dynamically injected scripts where currentScript is unset.
    var tagged = document.querySelectorAll("script[data-site]");
    script = tagged[tagged.length - 1];
  }
  if (!script) return;

  var siteKey = script.getAttribute("data-site");
  if (!siteKey) {
    console.error("[EmbedCMS] Missing data-site attribute on the embed script.");
    return;
  }

  var apiBase = new URL(script.src, window.location.href).origin;
  var typeFilter = script.getAttribute("data-type") || "";
  var routeParam = script.getAttribute("data-param") || "post";
  var pageSize = 12;

  // ----- Resolve the container -----------------------------------------
  var target = script.getAttribute("data-target");
  var root = target ? document.querySelector(target) : null;
  if (!root) {
    root = document.createElement("div");
    // When the script lives in <head> (deferred / GTM-style) there is no
    // visible sibling to insert after, so fall back to appending to <body>.
    var inHead = script.parentNode &&
      script.parentNode.nodeName.toUpperCase() === "HEAD";
    if (inHead || !script.parentNode) {
      document.body.appendChild(root);
    } else {
      script.parentNode.insertBefore(root, script.nextSibling);
    }
  }
  root.classList.add("ecms-root");

  // ----- One-time styles ------------------------------------------------
  injectStyles();

  // ----- State ----------------------------------------------------------
  var state = { posts: [], page: 1, total: 0, accent: "#4f46e5" };

  function api(path) {
    return apiBase + "/api/v1" + path;
  }

  function currentSlug() {
    return new URLSearchParams(window.location.search).get(routeParam);
  }

  function navigate(slug) {
    var url = new URL(window.location.href);
    if (slug) url.searchParams.set(routeParam, slug);
    else url.searchParams.delete(routeParam);
    window.history.pushState({ ecms: true }, "", url.toString());
    render();
    root.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  window.addEventListener("popstate", render);

  // ----- Rendering ------------------------------------------------------
  function render() {
    var slug = currentSlug();
    if (slug) renderPost(slug);
    else renderList(true);
  }

  function setAccent() {
    root.style.setProperty("--ecms-accent", state.accent);
  }

  function renderList(reset) {
    if (reset) {
      state.posts = [];
      state.page = 1;
      root.innerHTML = '<div class="ecms-loading">Loading…</div>';
    }
    var qs =
      "?site=" +
      encodeURIComponent(siteKey) +
      "&page=" +
      state.page +
      "&limit=" +
      pageSize +
      (typeFilter ? "&type=" + encodeURIComponent(typeFilter) : "");

    fetch(api("/posts" + qs))
      .then(toJson)
      .then(function (data) {
        if (data.error) return fail(data.error);
        state.accent = (data.site && data.site.themeColor) || state.accent;
        state.total = data.total;
        state.posts = state.posts.concat(data.posts);
        setAccent();
        paintList(data.hasMore);
      })
      .catch(function () {
        fail("Could not load content.");
      });
  }

  function paintList(hasMore) {
    if (!state.posts.length) {
      root.innerHTML = '<div class="ecms-empty">No posts published yet.</div>';
      return;
    }
    var html = '<div class="ecms-grid">';
    state.posts.forEach(function (p) {
      html +=
        '<a class="ecms-card" href="' +
        cardHref(p.slug) +
        '" data-slug="' +
        attr(p.slug) +
        '">' +
        (p.coverImage
          ? '<div class="ecms-card-img" style="background-image:url(\'' +
            attr(p.coverImage) +
            "')\"></div>"
          : "") +
        '<div class="ecms-card-body">' +
        '<span class="ecms-tag">' +
        esc(typeLabel(p.type)) +
        "</span>" +
        '<h3 class="ecms-card-title">' +
        esc(p.title) +
        "</h3>" +
        (p.excerpt
          ? '<p class="ecms-card-excerpt">' + esc(p.excerpt) + "</p>"
          : "") +
        tagsHtml(p.tags) +
        '<span class="ecms-date">' +
        esc(metaLine(p)) +
        "</span>" +
        "</div></a>";
    });
    html += "</div>";
    if (hasMore) {
      html += '<button class="ecms-more" type="button">Load more</button>';
    }
    root.innerHTML = html;

    Array.prototype.forEach.call(
      root.querySelectorAll(".ecms-card"),
      function (a) {
        a.addEventListener("click", function (e) {
          e.preventDefault();
          navigate(a.getAttribute("data-slug"));
        });
      }
    );
    var more = root.querySelector(".ecms-more");
    if (more)
      more.addEventListener("click", function () {
        state.page += 1;
        renderList(false);
      });
  }

  function renderPost(slug) {
    root.innerHTML = '<div class="ecms-loading">Loading…</div>';
    fetch(api("/posts/" + encodeURIComponent(slug) + "?site=" + encodeURIComponent(siteKey)))
      .then(toJson)
      .then(function (data) {
        if (data.error || !data.post) return fail("Post not found.");
        var p = data.post;
        state.accent = (data.site && data.site.themeColor) || state.accent;
        setAccent();

        var seo = p.seo || {};
        var seoTitle = seo.title || p.title;
        var seoDesc = seo.description || p.excerpt || "";
        document.title = seoTitle;
        setMeta("description", seoDesc);
        setMetaProp("og:title", seoTitle);
        setMetaProp("og:description", seoDesc);
        setMetaProp("og:type", "article");
        if (p.coverImage) setMetaProp("og:image", p.coverImage);

        root.innerHTML =
          '<article class="ecms-article">' +
          '<a class="ecms-back" href="' +
          cardHref(null) +
          '">← Back</a>' +
          '<span class="ecms-tag">' +
          esc(typeLabel(p.type)) +
          "</span>" +
          '<h1 class="ecms-title">' +
          esc(p.title) +
          "</h1>" +
          '<div class="ecms-meta">' +
          esc(metaLine(p)) +
          "</div>" +
          tagsHtml(p.tags) +
          (p.coverImage
            ? '<img class="ecms-cover" src="' +
              attr(p.coverImage) +
              '" alt="">'
            : "") +
          '<div class="ecms-content">' +
          p.contentHtml +
          "</div>" +
          "</article>";

        var back = root.querySelector(".ecms-back");
        if (back)
          back.addEventListener("click", function (e) {
            e.preventDefault();
            navigate(null);
          });
      })
      .catch(function () {
        fail("Could not load this post.");
      });
  }

  function fail(msg) {
    root.innerHTML = '<div class="ecms-error">' + esc(msg) + "</div>";
  }

  // ----- Helpers --------------------------------------------------------
  function toJson(r) {
    return r.json();
  }
  function cardHref(slug) {
    var url = new URL(window.location.href);
    if (slug) url.searchParams.set(routeParam, slug);
    else url.searchParams.delete(routeParam);
    return url.pathname + url.search;
  }
  function typeLabel(t) {
    return (
      { blog: "Blog", article: "Article", "case-study": "Case study", resource: "Resource" }[t] ||
      t
    );
  }
  function fmtDate(d) {
    if (!d) return "";
    try {
      return new Date(d).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch (e) {
      return "";
    }
  }
  function metaLine(p) {
    var parts = [];
    if (p.publishedAt) parts.push(fmtDate(p.publishedAt));
    if (p.readingTime) parts.push(p.readingTime + " min read");
    if (p.author) parts.push("by " + p.author);
    return parts.join(" · ");
  }
  function tagsHtml(tags) {
    if (!tags || !tags.length) return "";
    var chips = "";
    for (var i = 0; i < tags.length; i++) {
      chips += '<span class="ecms-chip">' + esc(tags[i]) + "</span>";
    }
    return '<div class="ecms-tags">' + chips + "</div>";
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function attr(s) {
    return esc(s).replace(/'/g, "%27");
  }
  function setMeta(name, content) {
    var el = document.querySelector('meta[name="' + name + '"]');
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute("name", name);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  }
  function setMetaProp(property, content) {
    var el = document.querySelector('meta[property="' + property + '"]');
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute("property", property);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  }

  function injectStyles() {
    if (document.getElementById("ecms-styles")) return;
    var css =
      ".ecms-root{--ecms-accent:#4f46e5;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0f172a;line-height:1.6;max-width:900px;margin:0 auto}" +
      ".ecms-loading,.ecms-empty,.ecms-error{padding:48px 0;text-align:center;color:#64748b}" +
      ".ecms-error{color:#b91c1c}" +
      ".ecms-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:24px}" +
      ".ecms-card{display:flex;flex-direction:column;text-decoration:none;color:inherit;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;background:#fff;transition:box-shadow .15s,transform .15s,border-color .15s}" +
      ".ecms-card:hover{box-shadow:0 8px 24px rgba(15,23,42,.08);transform:translateY(-2px);border-color:var(--ecms-accent)}" +
      ".ecms-card-img{height:170px;background-size:cover;background-position:center;background-color:#f1f5f9}" +
      ".ecms-card-body{padding:18px;display:flex;flex-direction:column;gap:8px}" +
      ".ecms-tag{align-self:flex-start;font-size:12px;font-weight:600;color:var(--ecms-accent);background:color-mix(in srgb,var(--ecms-accent) 12%,#fff);padding:2px 10px;border-radius:999px;text-transform:capitalize}" +
      ".ecms-card-title{font-size:18px;font-weight:700;margin:0;line-height:1.3}" +
      ".ecms-card-excerpt{margin:0;font-size:14px;color:#475569}" +
      ".ecms-date{font-size:12px;color:#94a3b8;margin-top:auto}" +
      ".ecms-more{display:block;margin:28px auto 0;padding:10px 22px;border:1px solid #e2e8f0;background:#fff;border-radius:10px;font-weight:600;cursor:pointer}" +
      ".ecms-more:hover{border-color:var(--ecms-accent);color:var(--ecms-accent)}" +
      ".ecms-article{max-width:720px;margin:0 auto}" +
      ".ecms-back{display:inline-block;margin-bottom:18px;color:#64748b;text-decoration:none;font-size:14px}" +
      ".ecms-back:hover{color:var(--ecms-accent)}" +
      ".ecms-title{font-size:34px;font-weight:800;line-height:1.15;margin:10px 0}" +
      ".ecms-meta{color:#94a3b8;font-size:14px;margin-bottom:20px}" +
      ".ecms-cover{width:100%;border-radius:16px;margin-bottom:24px}" +
      ".ecms-content{font-size:17px}" +
      ".ecms-content h1,.ecms-content h2,.ecms-content h3{font-weight:700;line-height:1.25;margin:1.4em 0 .5em}" +
      ".ecms-content h1{font-size:1.6em}.ecms-content h2{font-size:1.35em}.ecms-content h3{font-size:1.15em}" +
      ".ecms-content p,.ecms-content ul,.ecms-content ol,.ecms-content blockquote,.ecms-content pre{margin:.85em 0}" +
      ".ecms-content ul{list-style:disc;padding-left:1.4em}.ecms-content ol{list-style:decimal;padding-left:1.4em}" +
      ".ecms-content a{color:var(--ecms-accent)}" +
      ".ecms-content img{max-width:100%;border-radius:8px}" +
      ".ecms-content blockquote{border-left:3px solid #cbd5e1;padding-left:1rem;color:#475569}" +
      ".ecms-content pre{background:#0f172a;color:#e2e8f0;padding:1rem;border-radius:8px;overflow-x:auto;font-size:.9em}" +
      ".ecms-content :not(pre)>code{background:#e2e8f0;padding:.1em .35em;border-radius:4px;font-size:.9em}" +
      ".ecms-tags{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}" +
      ".ecms-chip{font-size:12px;color:#475569;background:#f1f5f9;border-radius:999px;padding:2px 10px}" +
      ".ecms-article .ecms-tags{margin:0 0 20px}";
    var style = document.createElement("style");
    style.id = "ecms-styles";
    style.textContent = css;
    document.head.appendChild(style);
  }

  // ----- Go -------------------------------------------------------------
  render();
})();
