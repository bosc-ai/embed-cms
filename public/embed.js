/*!
 * EmbedCMS — drop-in content front-end (v2)
 * ---------------------------------------------------------------------------
 * Paste ONE line in your <head> and you get a complete, self-managing blog /
 * resources section: list view, individual posts, search, filters, SEO tags,
 * structured data, sharing and related posts — all from a single snippet.
 *
 *   <head>
 *     <script src="https://YOUR_HOST/embed.js" data-site="pub_xxx" defer></script>
 *
 * Optionally choose where it mounts (otherwise it mounts itself):
 *   <div id="embedcms-content"></div>      ...and add data-target="#embedcms-content"
 *
 * Config (all optional except data-site):
 *   data-site      pub_xxx   your public site key (required)
 *   data-target    selector  where to render (default: auto-creates a container)
 *   data-type      blog      lock to one type: blog|article|case-study|resource
 *   data-view      grid      grid | list
 *   data-search    true      show the search box
 *   data-filters   true      show type/tag filter chips
 *   data-limit     9         posts per page
 *   data-param     post      URL query param used for single-post deep links
 *   data-accent    #22a45d   override the site's accent color
 *   data-heading   ""        optional heading shown above the list
 *   data-theme     auto      auto | light | dark
 */
(function () {
  "use strict";

  // ----- Locate this script tag ----------------------------------------
  var script = document.currentScript;
  if (!script) {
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
  var cfg = {
    target: script.getAttribute("data-target") || "",
    type: script.getAttribute("data-type") || "",
    view: (script.getAttribute("data-view") || "grid").toLowerCase(),
    search: attrBool(script.getAttribute("data-search"), true),
    filters: attrBool(script.getAttribute("data-filters"), true),
    limit: parseInt(script.getAttribute("data-limit"), 10) || 9,
    param: script.getAttribute("data-param") || "post",
    accent: script.getAttribute("data-accent") || "",
    heading: script.getAttribute("data-heading") || "",
    theme: (script.getAttribute("data-theme") || "light").toLowerCase(),
  };

  var state = {
    posts: [],
    page: 1,
    total: 0,
    hasMore: false,
    accent: cfg.accent || "#22a45d",
    activeType: "",
    activeTag: "",
    query: "",
    facets: null,
    searchTimer: null,
  };

  var root = null;
  var useTemplateMode = false;

  ready(init);

  function init() {
    // Detect if the target webpage contains custom templates for EmbedCMS
    var listContainer = document.getElementById("cms-blog-list") || document.querySelector('[data-cms="blog-list"]');
    var cardTemplate = document.getElementById("blog-card-template") || document.querySelector('[data-cms="card-template"]');
    var postContainer = document.getElementById("cms-blog-post") || document.querySelector('[data-cms="blog-post"]');

    if (listContainer && cardTemplate && postContainer) {
      useTemplateMode = true;
      root = listContainer; // We render list items straight into their list container
    } else {
      root = resolveMount();
      if (!root) return;
      root.classList.add("ecms-root");
      root.setAttribute("data-ecms-theme", cfg.theme);
      injectStyles();
    }

    setAccent();
    window.addEventListener("popstate", render);

    // Prime facets (types/tags) for filter chips, then render.
    if (cfg.filters && !cfg.type && !useTemplateMode) {
      fetchJson(api("/meta?site=" + enc(siteKey)))
        .then(function (m) {
          if (m && !m.error) {
            state.facets = m;
            if (m.site && m.site.themeColor && !cfg.accent) {
              state.accent = m.site.themeColor;
              setAccent();
            }
          }
        })
        .catch(noop)
        .then(render);
    } else {
      render();
    }
  }

  // ----- Mount resolution ----------------------------------------------
  function resolveMount() {
    if (cfg.target) {
      var el = document.querySelector(cfg.target);
      if (el) return el;
    }
    var el2 = document.createElement("div");
    el2.id = "embedcms-content";
    if (script.parentNode && script.parentNode !== document.head) {
      script.parentNode.insertBefore(el2, script.nextSibling);
    } else {
      document.body.appendChild(el2);
    }
    return el2;
  }

  // ----- Routing --------------------------------------------------------
  function currentSlug() {
    return new URLSearchParams(window.location.search).get(cfg.param);
  }
  function hrefFor(slug) {
    var url = new URL(window.location.href);
    if (slug) url.searchParams.set(cfg.param, slug);
    else url.searchParams.delete(cfg.param);
    return url.pathname + url.search + url.hash;
  }
  function navigate(slug) {
    window.history.pushState({ ecms: true }, "", hrefFor(slug));
    render();
    try {
      var scrollTarget = useTemplateMode 
        ? (document.getElementById("cms-blog-post") || document.querySelector('[data-cms="blog-post"]') || root)
        : root;
      scrollTarget.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {}
  }

  function render() {
    var slug = currentSlug();
    if (slug) renderPost(slug);
    else renderList(true);
  }

  // ----- List view ------------------------------------------------------
  function buildQuery() {
    var qs = "?site=" + enc(siteKey) + "&page=" + state.page + "&limit=" + cfg.limit;
    var type = cfg.type || state.activeType;
    if (type) qs += "&type=" + enc(type);
    if (state.activeTag) qs += "&tag=" + enc(state.activeTag);
    if (state.query) qs += "&q=" + enc(state.query);
    return qs;
  }

  function renderList(reset) {
    if (useTemplateMode) {
      // Manage template display states
      var listContainer = document.getElementById("cms-blog-list") || document.querySelector('[data-cms="blog-list"]');
      var postContainer = document.getElementById("cms-blog-post") || document.querySelector('[data-cms="blog-post"]');
      if (listContainer) {
        listContainer.style.display = "";
        listContainer.removeAttribute("hidden");
      }
      if (postContainer) {
        postContainer.style.display = "none";
        postContainer.setAttribute("hidden", "true");
      }

      // Hide template empty state initially
      var emptyState = document.querySelector(".blog-empty");
      if (emptyState) emptyState.style.display = "none";
    }

    if (reset) {
      state.posts = [];
      state.page = 1;
      if (!useTemplateMode) {
        root.innerHTML = chrome(skeletonGrid());
        wireChrome();
      }
    }

    fetchJson(api("/posts" + buildQuery()))
      .then(function (data) {
        if (data.error) return fail(data.error);
        if (data.site && data.site.themeColor && !cfg.accent) {
          state.accent = data.site.themeColor;
          setAccent();
        }
        state.total = data.total;
        state.hasMore = data.hasMore;
        state.posts = reset ? data.posts : state.posts.concat(data.posts);
        
        if (useTemplateMode) {
          paintTemplateList();
        } else {
          paintList();
        }
      })
      .catch(function () {
        fail("Could not load content.");
      });
  }

  // Shell shared by list states: heading + search + filter chips + body slot.
  function chrome(bodyHtml) {
    var html = '<div class="ecms-shell">';
    if (cfg.heading) html += '<h2 class="ecms-heading">' + esc(cfg.heading) + "</h2>";

    var hasToolbar = cfg.search || (cfg.filters && !cfg.type);
    if (hasToolbar) {
      html += '<div class="ecms-toolbar">';
      if (cfg.search) {
        html +=
          '<div class="ecms-search"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M9 3a6 6 0 014.7 9.7l3.3 3.3-1.4 1.4-3.3-3.3A6 6 0 119 3zm0 2a4 4 0 100 8 4 4 0 000-8z"/></svg>' +
          '<input class="ecms-search-input" type="search" placeholder="Search…" value="' +
          attr(state.query) +
          '" aria-label="Search posts"></div>';
      }
      html += "</div>";

      if (cfg.filters && !cfg.type && state.facets) html += filterChips();
    }

    html += '<div class="ecms-body">' + bodyHtml + "</div></div>";
    return html;
  }

  function filterChips() {
    var f = state.facets;
    var html = '<div class="ecms-chips-row">';
    html +=
      '<button class="ecms-fchip' +
      (state.activeType ? "" : " is-active") +
      '" data-type="">All</button>';
    (f.types || []).forEach(function (t) {
      html +=
        '<button class="ecms-fchip' +
        (state.activeType === t.type ? " is-active" : "") +
        '" data-type="' +
        attr(t.type) +
        '">' +
        esc(typeLabel(t.type)) +
        ' <span class="ecms-count">' +
        t.count +
        "</span></button>";
    });
    html += "</div>";

    var tags = (f.tags || []).slice(0, 12);
    if (tags.length) {
      html += '<div class="ecms-chips-row ecms-tagrow">';
      tags.forEach(function (t) {
        html +=
          '<button class="ecms-tchip' +
          (state.activeTag === t.tag ? " is-active" : "") +
          '" data-tag="' +
          attr(t.tag) +
          '">#' +
          esc(t.tag) +
          "</button>";
      });
      html += "</div>";
    }
    return html;
  }

  function paintList() {
    var body = root.querySelector(".ecms-body");
    if (!body) {
      root.innerHTML = chrome("");
      wireChrome();
      body = root.querySelector(".ecms-body");
    }
    if (!state.posts.length) {
      body.innerHTML =
        '<div class="ecms-empty">' +
        (state.query || state.activeTag || state.activeType
          ? "No posts match your filters."
          : "No posts published yet.") +
        "</div>";
      return;
    }

    var cls = cfg.view === "list" ? "ecms-list" : "ecms-grid";
    var html = '<div class="' + cls + '">';
    state.posts.forEach(function (p) {
      html += cardHtml(p);
    });
    html += "</div>";
    if (state.hasMore) {
      html += '<div class="ecms-more-wrap"><button class="ecms-more" type="button">Load more</button></div>';
    }
    body.innerHTML = html;

    each(body.querySelectorAll(".ecms-card"), function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        navigate(a.getAttribute("data-slug"));
      });
    });
    var more = body.querySelector(".ecms-more");
    if (more)
      more.addEventListener("click", function () {
        state.page += 1;
        more.textContent = "Loading…";
        renderList(false);
      });
  }

  // Render method utilizing template tags embedded directly in user code
  function paintTemplateList() {
    var listContainer = document.getElementById("cms-blog-list") || document.querySelector('[data-cms="blog-list"]');
    var cardTemplate = document.getElementById("blog-card-template") || document.querySelector('[data-cms="card-template"]');
    if (!listContainer || !cardTemplate) return;

    listContainer.innerHTML = ""; // Clean list

    if (!state.posts.length) {
      var emptyState = document.querySelector(".blog-empty");
      if (emptyState) emptyState.style.display = "block";
      return;
    }

    state.posts.forEach(function (p) {
      var clone = cardTemplate.content.cloneNode(true);
      
      // Wire deep link action on card link
      var cardEl = clone.querySelector('[data-cms="card"]') || clone.querySelector('a');
      if (cardEl) {
        cardEl.setAttribute("href", hrefFor(p.slug));
        cardEl.setAttribute("data-slug", p.slug);
        cardEl.addEventListener("click", function (e) {
          e.preventDefault();
          navigate(p.slug);
        });
      }

      // Map image
      var imgEl = clone.querySelector('[data-cms="card-image"]') || clone.querySelector('.blog-card-media');
      if (imgEl && p.coverImage) {
        imgEl.style.backgroundImage = "url('" + p.coverImage.replace(/'/g, "%27") + "')";
      }

      // Map details
      var catEl = clone.querySelector('[data-cms="card-category"]') || clone.querySelector('.cat');
      if (catEl) catEl.textContent = typeLabel(p.type);

      var dateEl = clone.querySelector('[data-cms="card-date"]') || clone.querySelector('.date');
      if (dateEl) dateEl.textContent = fmtDate(p.publishedAt) || "Recently";

      var titleEl = clone.querySelector('[data-cms="card-title"]') || clone.querySelector('h2') || clone.querySelector('h3');
      if (titleEl) titleEl.textContent = p.title;

      var excEl = clone.querySelector('[data-cms="card-excerpt"]') || clone.querySelector('p');
      if (excEl) excEl.textContent = p.excerpt || "";

      listContainer.appendChild(clone);
    });
  }

  function cardHtml(p) {
    return (
      '<a class="ecms-card" href="' +
      attr(hrefFor(p.slug)) +
      '" data-slug="' +
      attr(p.slug) +
      '">' +
      (p.coverImage
        ? '<div class="ecms-card-img" style="background-image:url(\'' + attr(p.coverImage) + "')\"></div>"
        : "") +
      '<div class="ecms-card-body">' +
      '<span class="ecms-tag">' + esc(typeLabel(p.type)) + "</span>" +
      '<h3 class="ecms-card-title">' + esc(p.title) + "</h3>" +
      (p.excerpt ? '<p class="ecms-card-excerpt">' + esc(p.excerpt) + "</p>" : "") +
      tagsHtml(p.tags) +
      '<span class="ecms-date">' + esc(metaLine(p)) + "</span>" +
      "</div></a>"
    );
  }

  // ----- Single post ----------------------------------------------------
  function renderPost(slug) {
    if (useTemplateMode) {
      // Swap wrapper state
      var listContainer = document.getElementById("cms-blog-list") || document.querySelector('[data-cms="blog-list"]');
      var postContainer = document.getElementById("cms-blog-post") || document.querySelector('[data-cms="blog-post"]');
      if (listContainer) {
        listContainer.style.display = "none";
        listContainer.setAttribute("hidden", "true");
      }
      if (postContainer) {
        postContainer.style.display = "";
        postContainer.removeAttribute("hidden");
      }

      // Add a skeleton effect
      var titleEl = postContainer.querySelector('[data-cms="post-title"]');
      var bodyEl = postContainer.querySelector('[data-cms="post-body"]');
      if (titleEl) titleEl.textContent = "Loading post…";
      if (bodyEl) bodyEl.innerHTML = "<p>Reading content from EmbedCMS servers…</p>";
    } else {
      root.innerHTML =
        '<div class="ecms-shell"><div class="ecms-skel-article">' +
        '<div class="ecms-skel ecms-skel-line w40"></div>' +
        '<div class="ecms-skel ecms-skel-title"></div>' +
        '<div class="ecms-skel ecms-skel-cover"></div>' +
        '<div class="ecms-skel ecms-skel-line"></div><div class="ecms-skel ecms-skel-line"></div>' +
        '<div class="ecms-skel ecms-skel-line w80"></div></div></div>';
    }

    fetchJson(api("/posts/" + enc(slug) + "?site=" + enc(siteKey)))
      .then(function (data) {
        if (data.error || !data.post) return fail("Post not found.");
        var p = data.post;
        if (data.site && data.site.themeColor && !cfg.accent) {
          state.accent = data.site.themeColor;
          setAccent();
        }
        applySeo(p);

        if (useTemplateMode) {
          paintTemplatePost(p);
        } else {
          var url = window.location.href;
          root.innerHTML =
            '<div class="ecms-shell"><article class="ecms-article">' +
            '<a class="ecms-back" href="' + attr(hrefFor(null)) + '">← All posts</a>' +
            '<span class="ecms-tag">' + esc(typeLabel(p.type)) + "</span>" +
            '<h1 class="ecms-title">' + esc(p.title) + "</h1>" +
            '<div class="ecms-meta">' + esc(metaLine(p)) + "</div>" +
            tagsHtml(p.tags) +
            (p.coverImage ? '<img class="ecms-cover" src="' + attr(p.coverImage) + '" alt="">' : "") +
            '<div class="ecms-content">' + p.contentHtml + "</div>" +
            faqHtml(p.faqs) +
            shareBar(p, url) +
            '<div class="ecms-related"></div>' +
            "</article></div>";

          var back = root.querySelector(".ecms-back");
          if (back)
            back.addEventListener("click", function (e) {
              e.preventDefault();
              navigate(null);
            });
          wireShare(url);
          loadRelated(p);
        }
      })
      .catch(function () {
        fail("Could not load this post.");
      });
  }

  function paintTemplatePost(p) {
    var postContainer = document.getElementById("cms-blog-post") || document.querySelector('[data-cms="blog-post"]');
    if (!postContainer) return;

    var catEl = postContainer.querySelector('[data-cms="post-category"]');
    if (catEl) catEl.textContent = typeLabel(p.type);

    var dateEl = postContainer.querySelector('[data-cms="post-date"]');
    if (dateEl) dateEl.textContent = fmtDate(p.publishedAt) || "Recently";

    var titleEl = postContainer.querySelector('[data-cms="post-title"]');
    if (titleEl) titleEl.textContent = p.title;

    var bodyEl = postContainer.querySelector('[data-cms="post-body"]');
    if (bodyEl) bodyEl.innerHTML = p.contentHtml + faqHtml(p.faqs);

    // Attach go back link action if elements present
    var backBtn = postContainer.querySelector('[data-cms="back-link"]') || postContainer.querySelector('.ecms-back');
    if (backBtn) {
      backBtn.setAttribute("href", hrefFor(null));
      backBtn.addEventListener("click", function (e) {
        e.preventDefault();
        navigate(null);
      });
    }
  }

  function shareBar(p, url) {
    var t = enc(p.title);
    var u = enc(url);
    return (
      '<div class="ecms-share">' +
      '<span class="ecms-share-label">Share</span>' +
      '<button class="ecms-share-btn" data-copy="' + attr(url) + '" title="Copy link" aria-label="Copy link">🔗</button>' +
      '<a class="ecms-share-btn" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?url=' + u + "&text=" + t + '" aria-label="Share on X">𝕏</a>' +
      '<a class="ecms-share-btn" target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url=' + u + '" aria-label="Share on LinkedIn">in</a>' +
      '<a class="ecms-share-btn" target="_blank" rel="noopener" href="https://api.whatsapp.com/send?text=' + t + "%20" + u + '" aria-label="Share on WhatsApp">✆</a>' +
      "</div>"
    );
  }

  function wireShare(url) {
    var copyBtn = root.querySelector(".ecms-share-btn[data-copy]");
    if (copyBtn)
      copyBtn.addEventListener("click", function () {
        var done = function () {
          var old = copyBtn.textContent;
          copyBtn.textContent = "✓";
          setTimeout(function () {
            copyBtn.textContent = old;
          }, 1500);
        };
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, noop);
      });
  }

  function loadRelated(post) {
    var box = root.querySelector(".ecms-related");
    if (!box) return;
    var sameType = api("/posts?site=" + enc(siteKey) + "&type=" + enc(post.type) + "&limit=4");
    var anyType = api("/posts?site=" + enc(siteKey) + "&limit=4");
    var pick = function (data) {
      return (data && data.posts ? data.posts : []).filter(function (x) {
        return x.slug !== post.slug;
      });
    };
    fetchJson(sameType)
      .then(function (data) {
        var rel = pick(data);
        if (rel.length) return rel;
        return fetchJson(anyType).then(pick);
      })
      .then(function (rel) {
        rel = (rel || []).slice(0, 3);
        if (!rel.length) return;
        var html = '<h3 class="ecms-related-title">More to read</h3><div class="ecms-grid">';
        rel.forEach(function (p) {
          html += cardHtml(p);
        });
        html += "</div>";
        box.innerHTML = html;
        each(box.querySelectorAll(".ecms-card"), function (a) {
          a.addEventListener("click", function (e) {
            e.preventDefault();
            navigate(a.getAttribute("data-slug"));
          });
        });
      })
      .catch(noop);
  }

  // ----- Toolbar wiring (search + chips) --------------------------------
  function wireChrome() {
    var input = root.querySelector(".ecms-search-input");
    if (input) {
      input.addEventListener("input", function () {
        clearTimeout(state.searchTimer);
        var v = input.value;
        state.searchTimer = setTimeout(function () {
          state.query = v.trim();
          renderList(true);
          var again = root.querySelector(".ecms-search-input");
          if (again) {
            again.focus();
            var val = again.value;
            again.value = "";
            again.value = val;
          }
        }, 300);
      });
    }
    each(root.querySelectorAll(".ecms-fchip"), function (b) {
      b.addEventListener("click", function () {
        state.activeType = b.getAttribute("data-type") || "";
        renderList(true);
      });
    });
    each(root.querySelectorAll(".ecms-tchip"), function (b) {
      b.addEventListener("click", function () {
        var t = b.getAttribute("data-tag") || "";
        state.activeTag = state.activeTag === t ? "" : t;
        renderList(true);
      });
    });
  }

  // ----- SEO ------------------------------------------------------------
  function applySeo(p) {
    var seo = p.seo || {};
    var title = seo.title || p.title;
    var desc = seo.description || p.excerpt || "";
    document.title = title;
    setMeta("description", desc);
    setProp("og:title", title);
    setProp("og:description", desc);
    setProp("og:type", "article");
    setProp("og:url", window.location.href);
    if (p.coverImage) setProp("og:image", p.coverImage);
    setMeta("twitter:card", p.coverImage ? "summary_large_image" : "summary");
    setMeta("twitter:title", title);
    setMeta("twitter:description", desc);
    setCanonical(window.location.href);
    var faqs = cleanFaqs(p.faqs);
    var graph = [
      {
        "@type": "Article",
        headline: p.title,
        description: desc,
        image: p.coverImage || undefined,
        datePublished: p.publishedAt || undefined,
        author: p.author ? { "@type": "Person", name: p.author } : undefined,
        mainEntityOfPage: window.location.href,
      },
    ];
    if (faqs.length) {
      graph.push({
        "@type": "FAQPage",
        mainEntity: faqs.map(function (faq) {
          return {
            "@type": "Question",
            name: faq.q,
            acceptedAnswer: {
              "@type": "Answer",
              text: faq.a,
            },
          };
        }),
      });
    }
    setJsonLd({
      "@context": "https://schema.org",
      "@graph": graph,
    });
  }

  // ----- Helpers --------------------------------------------------------
  function api(path) {
    return apiBase + "/api/v1" + path;
  }
  function fetchJson(url) {
    return fetch(url).then(function (r) {
      return r.json();
    });
  }
  function fail(msg) {
    if (useTemplateMode) {
      var bodyEl = document.querySelector('[data-cms="post-body"]');
      if (bodyEl) bodyEl.innerHTML = '<p style="color:#b91c1c;">Error: ' + esc(msg) + "</p>";
    } else {
      root.innerHTML = '<div class="ecms-shell"><div class="ecms-error">' + esc(msg) + "</div></div>";
    }
  }
  function setAccent() {
    if (root && !useTemplateMode) root.style.setProperty("--ecms-accent", state.accent);
  }
  function typeLabel(t) {
    return (
      { blog: "Blog", article: "Article", "case-study": "Case study", "help-center": "Help center", resource: "Resource" }[t] || t
    );
  }
  function cleanFaqs(faqs) {
    if (!Array.isArray(faqs)) return [];
    return faqs
      .map(function (faq) {
        return {
          q: String(faq && faq.q ? faq.q : "").trim(),
          a: String(faq && faq.a ? faq.a : "").trim(),
        };
      })
      .filter(function (faq) {
        return faq.q && faq.a;
      });
  }
  function faqHtml(faqs) {
    var clean = cleanFaqs(faqs);
    if (!clean.length) return "";
    var html = '<section class="ecms-faqs" aria-labelledby="ecms-faqs-title">';
    html += '<h2 id="ecms-faqs-title" class="ecms-faqs-title">FAQs</h2>';
    clean.forEach(function (faq) {
      html +=
        '<details class="ecms-faq"><summary>' +
        esc(faq.q) +
        "</summary><p>" +
        esc(faq.a) +
        "</p></details>";
    });
    html += "</section>";
    return html;
  }
  function fmtDate(d) {
    if (!d) return "";
    try {
      return new Date(d).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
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
  function skeletonGrid() {
    var cls = cfg.view === "list" ? "ecms-list" : "ecms-grid";
    var card =
      '<div class="ecms-card ecms-skel-card">' +
      '<div class="ecms-skel ecms-skel-img"></div>' +
      '<div class="ecms-card-body"><div class="ecms-skel ecms-skel-line w40"></div>' +
      '<div class="ecms-skel ecms-skel-line"></div><div class="ecms-skel ecms-skel-line w80"></div></div></div>';
    return '<div class="' + cls + '">' + card + card + card + "</div>";
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function attr(s) {
    return esc(s).replace(/'/g, "%27");
  }
  function enc(s) {
    return encodeURIComponent(s == null ? "" : s);
  }
  function attrBool(v, dflt) {
    if (v == null) return dflt;
    return !/^(false|0|no|off)$/i.test(v);
  }
  function each(list, fn) {
    Array.prototype.forEach.call(list, fn);
  }
  function noop() {}
  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }
  function setMeta(name, content) {
    upsert('meta[name="' + name + '"]', "meta", "name", name).setAttribute("content", content);
  }
  function setProp(property, content) {
    upsert('meta[property="' + property + '"]', "meta", "property", property).setAttribute(
      "content",
      content
    );
  }
  function setCanonical(href) {
    upsert('link[rel="canonical"]', "link", "rel", "canonical").setAttribute("href", href);
  }
  function upsert(selector, tag, keyAttr, keyVal) {
    var el = document.head.querySelector(selector);
    if (!el) {
      el = document.createElement(tag);
      el.setAttribute(keyAttr, keyVal);
      document.head.appendChild(el);
    }
    return el;
  }
  function setJsonLd(obj) {
    var clean = JSON.parse(JSON.stringify(obj));
    var el = document.getElementById("ecms-jsonld");
    if (!el) {
      el = document.createElement("script");
      el.type = "application/ld+json";
      el.id = "ecms-jsonld";
      document.head.appendChild(el);
    }
    el.textContent = JSON.stringify(clean);
  }

  // ----- Styles ---------------------------------------------------------
  function injectStyles() {
    if (document.getElementById("ecms-styles")) return;
    var css = [
      ".ecms-root{--ecms-accent:#22a45d;--ecms-bg:transparent;--ecms-fg:#0f172a;--ecms-muted:#64748b;--ecms-faint:#94a3b8;--ecms-card:#fff;--ecms-border:#e2e8f0;--ecms-chip:#f1f5f9;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:var(--ecms-fg);line-height:1.6;max-width:1040px;margin:0 auto}",
      '.ecms-root[data-ecms-theme="dark"]{--ecms-fg:#e5e7eb;--ecms-muted:#9ca3af;--ecms-faint:#6b7280;--ecms-card:#0b1220;--ecms-border:#1f2937;--ecms-chip:#111827}',
      '@media (prefers-color-scheme: dark){.ecms-root[data-ecms-theme="auto"]{--ecms-fg:#e5e7eb;--ecms-muted:#9ca3af;--ecms-faint:#6b7280;--ecms-card:#0b1220;--ecms-border:#1f2937;--ecms-chip:#111827}}',
      ".ecms-shell{padding:4px 0}",
      ".ecms-heading{font-size:28px;font-weight:800;margin:0 0 18px}",
      ".ecms-toolbar{display:flex;justify-content:flex-end;margin-bottom:14px}",
      ".ecms-search{position:relative;width:100%;max-width:320px}",
      ".ecms-search svg{position:absolute;left:12px;top:50%;transform:translateY(-50%);width:18px;height:18px;fill:var(--ecms-faint)}",
      ".ecms-search-input{width:100%;padding:10px 12px 10px 38px;border:1px solid var(--ecms-border);border-radius:10px;background:var(--ecms-card);color:var(--ecms-fg);font-size:14px;outline:none}",
      ".ecms-search-input:focus{border-color:var(--ecms-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--ecms-accent) 18%,transparent)}",
      ".ecms-chips-row{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}",
      ".ecms-tagrow{margin-bottom:18px}",
      ".ecms-fchip{cursor:pointer;border:1px solid var(--ecms-border);background:var(--ecms-card);color:var(--ecms-muted);font:inherit;font-size:13px;font-weight:600;padding:6px 12px;border-radius:999px;transition:all .15s}",
      ".ecms-fchip:hover{border-color:var(--ecms-accent);color:var(--ecms-accent)}",
      ".ecms-fchip.is-active{background:var(--ecms-accent);border-color:var(--ecms-accent);color:#fff}",
      ".ecms-count{opacity:.65;font-weight:500}",
      ".ecms-tchip{cursor:pointer;border:0;background:var(--ecms-chip);color:var(--ecms-muted);font:inherit;font-size:12px;padding:4px 10px;border-radius:999px;transition:all .15s}",
      ".ecms-tchip:hover{color:var(--ecms-accent)}",
      ".ecms-tchip.is-active{background:var(--ecms-accent);color:#fff}",
      ".ecms-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:24px}",
      ".ecms-list{display:flex;flex-direction:column;gap:16px}",
      ".ecms-card{display:flex;flex-direction:column;text-decoration:none;color:inherit;border:1px solid var(--ecms-border);border-radius:16px;overflow:hidden;background:var(--ecms-card);transition:box-shadow .15s,transform .15s,border-color .15s}",
      ".ecms-card:hover{box-shadow:0 10px 30px rgba(15,23,42,.10);transform:translateY(-2px);border-color:var(--ecms-accent)}",
      ".ecms-list .ecms-card{flex-direction:row}",
      ".ecms-list .ecms-card-img{width:240px;height:auto;min-height:150px;flex-shrink:0}",
      ".ecms-card-img{height:170px;background-size:cover;background-position:center;background-color:var(--ecms-chip)}",
      ".ecms-card-body{padding:18px;display:flex;flex-direction:column;gap:8px}",
      ".ecms-tag{align-self:flex-start;font-size:12px;font-weight:600;color:var(--ecms-accent);background:color-mix(in srgb,var(--ecms-accent) 12%,transparent);padding:2px 10px;border-radius:999px;text-transform:capitalize}",
      ".ecms-card-title{font-size:18px;font-weight:700;margin:0;line-height:1.3}",
      ".ecms-card-excerpt{margin:0;font-size:14px;color:var(--ecms-muted)}",
      ".ecms-date{font-size:12px;color:var(--ecms-faint);margin-top:auto}",
      ".ecms-more-wrap{text-align:center}",
      ".ecms-more{display:inline-block;margin:28px auto 0;padding:10px 24px;border:1px solid var(--ecms-border);background:var(--ecms-card);color:inherit;border-radius:10px;font:inherit;font-weight:600;cursor:pointer}",
      ".ecms-more:hover{border-color:var(--ecms-accent);color:var(--ecms-accent)}",
      ".ecms-article{max-width:720px;margin:0 auto}",
      ".ecms-back{display:inline-block;margin-bottom:18px;color:var(--ecms-muted);text-decoration:none;font-size:14px}",
      ".ecms-back:hover{color:var(--ecms-accent)}",
      ".ecms-title{font-size:36px;font-weight:800;line-height:1.15;margin:10px 0}",
      ".ecms-meta{color:var(--ecms-faint);font-size:14px;margin-bottom:18px}",
      ".ecms-cover{width:100%;border-radius:16px;margin-bottom:24px}",
      ".ecms-content{font-size:17px}",
      ".ecms-content h1,.ecms-content h2,.ecms-content h3{font-weight:700;line-height:1.25;margin:1.4em 0 .5em}",
      ".ecms-content h1{font-size:1.6em}.ecms-content h2{font-size:1.35em}.ecms-content h3{font-size:1.15em}",
      ".ecms-content p,.ecms-content ul,.ecms-content ol,.ecms-content blockquote,.ecms-content pre{margin:.9em 0}",
      ".ecms-content ul{list-style:disc;padding-left:1.4em}.ecms-content ol{list-style:decimal;padding-left:1.4em}",
      ".ecms-content a{color:var(--ecms-accent)}",
      ".ecms-content img{max-width:100%;border-radius:8px}",
      ".ecms-content blockquote{border-left:3px solid var(--ecms-border);padding-left:1rem;color:var(--ecms-muted)}",
      ".ecms-content pre{background:#0f172a;color:#e2e8f0;padding:1rem;border-radius:8px;overflow-x:auto;font-size:.9em}",
      ".ecms-content :not(pre)>code{background:var(--ecms-chip);padding:.1em .35em;border-radius:4px;font-size:.9em}",
      ".ecms-faqs{margin-top:36px;border-top:1px solid var(--ecms-border);padding-top:24px}",
      ".ecms-faqs-title{font-size:22px;font-weight:700;margin:0 0 14px}",
      ".ecms-faq{border:1px solid var(--ecms-border);border-radius:12px;background:var(--ecms-card);margin:10px 0;overflow:hidden}",
      ".ecms-faq summary{cursor:pointer;font-weight:700;padding:14px 16px;list-style:none}",
      ".ecms-faq summary::-webkit-details-marker{display:none}",
      ".ecms-faq p{color:var(--ecms-muted);margin:0;padding:0 16px 16px}",
      ".ecms-tags{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}",
      ".ecms-chip{font-size:12px;color:var(--ecms-muted);background:var(--ecms-chip);border-radius:9999px;padding:2px 10px}",
      ".ecms-article .ecms-tags{margin:0 0 20px}",
      ".ecms-share{display:flex;align-items:center;gap:8px;margin:28px 0;padding-top:18px;border-top:1px solid var(--ecms-border)}",
      ".ecms-share-label{font-size:13px;color:var(--ecms-faint);margin-right:4px}",
      ".ecms-share-btn{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:999px;border:1px solid var(--ecms-border);background:var(--ecms-card);color:var(--ecms-muted);text-decoration:none;font-size:14px;cursor:pointer;transition:all .15s}",
      ".ecms-share-btn:hover{border-color:var(--ecms-accent);color:var(--ecms-accent)}",
      ".ecms-related{margin-top:40px}",
      ".ecms-related-title{font-size:20px;font-weight:700;margin:0 0 16px}",
      ".ecms-loading,.ecms-empty,.ecms-error{padding:56px 0;text-align:center;color:var(--ecms-muted)}",
      ".ecms-error{color:#b91c1c}",
      ".ecms-skel{background:linear-gradient(90deg,var(--ecms-chip) 25%,color-mix(in srgb,var(--ecms-chip) 60%,transparent) 50%,var(--ecms-chip) 75%);background-size:200% 100%;animation:ecms-shimmer 1.3s infinite;border-radius:6px}",
      ".ecms-skel-card{pointer-events:none}",
      ".ecms-skel-img{height:170px;border-radius:0}",
      ".ecms-skel-line{height:12px;margin:8px 0}",
      ".ecms-skel-line.w40{width:40%}.ecms-skel-line.w80{width:80%}",
      ".ecms-skel-article{max-width:720px;margin:0 auto}",
      ".ecms-skel-title{height:34px;width:70%;margin:14px 0}",
      ".ecms-skel-cover{height:280px;margin:18px 0}",
      "@keyframes ecms-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}",
      "@media (max-width:560px){.ecms-list .ecms-card{flex-direction:column}.ecms-list .ecms-card-img{width:100%}.ecms-title{font-size:28px}}",
    ].join("");
    var style = document.createElement("style");
    style.id = "ecms-styles";
    style.textContent = css;
    document.head.appendChild(style);
  }
})();
