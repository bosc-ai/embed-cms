(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    renderHeader();
    renderFooter();
  }

  const logoSvg = `
    <svg viewBox="0 0 512 512" width="28" height="28" style="vertical-align:middle;margin-right:8px;border-radius:50%">
      <circle cx="256" cy="256" r="244" fill="#22c55e" stroke="#ffffff" stroke-width="12"/>
      <g fill="none" stroke="#ffffff" stroke-linecap="round" stroke-linejoin="round">
        <g stroke-width="36">
          <polyline points="208,192 140,256 208,320"/>
          <polyline points="304,192 372,256 304,320"/>
          <line x1="232" y1="340" x2="280" y2="172"/>
        </g>
        <g stroke-width="18">
          <line x1="96" y1="222" x2="124" y2="222"/>
          <line x1="72" y1="256" x2="124" y2="256"/>
          <line x1="96" y1="290" x2="124" y2="290"/>
          <line x1="388" y1="222" x2="416" y2="222"/>
          <line x1="388" y1="256" x2="440" y2="256"/>
          <line x1="388" y1="290" x2="416" y2="290"/>
        </g>
      </g>
    </svg>
  `;

  function renderHeader() {
    const el = document.getElementById("sp-header");
    if (!el) return;

    const path = window.location.pathname;
    const active = (name) => path.includes(name) ? "active" : "";

    el.innerHTML = `
      <div class="wrap">
        <a href="/index.html" class="brand">
          ${logoSvg}
          <span>EmbedCMS</span>
        </a>
        <nav>
          <a href="/how-it-works.html" class="${active("how-it-works")}">How It Works</a>
          <a href="/features.html" class="${active("features")}">Features</a>
          <a href="/pricing.html" class="${active("pricing")}">Pricing</a>
          <a href="/case-studies.html" class="${active("case-studies")}">Case Studies</a>
          <a href="/methods.html" class="${active("methods") || active("method-")}">Methods</a>
          <a href="/resources.html" class="${active("resources")}">Resources</a>
        </nav>
        <a href="/signup" class="btn-primary">
          Get Started
        </a>
      </div>
    `;
  }

  function renderFooter() {
    const el = document.getElementById("sp-footer");
    if (!el) return;

    const path = window.location.pathname;
    const active = (name) => path.includes(name) ? "active" : "";

    el.innerHTML = `
      <div class="wrap">
        <div class="footer-cols">
          <!-- Col 1 -->
          <div>
            <a href="/index.html" class="brand">
              ${logoSvg}
              <span>EmbedCMS</span>
            </a>
            <p class="footer-desc">
              The headless CMS that embeds anywhere in 2 minutes. Publish articles, resources, and updates to any tech stack seamlessly.
            </p>
            <a href="/signup" class="btn-primary">
              Get Started Free
            </a>
          </div>

          <!-- Col 2 -->
          <div>
            <p class="footer-col-title">Product</p>
            <ul class="footer-links">
              <li><a href="/how-it-works.html" class="${active("how-it-works")}">How It Works</a></li>
              <li><a href="/features.html" class="${active("features")}">Features</a></li>
              <li><a href="/pricing.html" class="${active("pricing")}">Pricing</a></li>
              <li><a href="/case-studies.html" class="${active("case-studies")}">Case Studies</a></li>
            </ul>
          </div>

          <!-- Col 3 -->
          <div>
            <p class="footer-col-title">Company</p>
            <ul class="footer-links">
              <li><a href="/about.html" class="${active("about")}">About Us</a></li>
              <li><a href="/contact.html" class="${active("contact")}">Contact</a></li>
              <li><a href="/methods.html" class="${active("methods") || active("method-")}">Methods</a></li>
              <li><a href="#">Blog<span class="footer-badge">Soon</span></a></li>
              <li><a href="#">Articles<span class="footer-badge">Soon</span></a></li>
              <li><a href="/resources.html" class="${active("resources")}">Resources</a></li>
            </ul>
            <div class="footer-contact-info">
              <p>support@embedcms.com</p>
            </div>
          </div>
        </div>

        <div class="footer-bottom">
          <p>&copy; 2026 EmbedCMS. All rights reserved.</p>
          <div class="footer-bottom-links">
            <a href="/privacy.html">Privacy</a>
            <a href="/terms.html">Terms</a>
            <a href="/refunds.html">Refunds</a>
            <a href="/delivery.html">Delivery</a>
          </div>
        </div>
      </div>
    `;
  }
})();
