(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    renderHeader();
    renderFooter();
    renderChatWidget();
  }

  function renderHeader() {
    const el = document.getElementById("sp-header");
    if (!el) return;

    const path = window.location.pathname;
    const active = (name) => path.includes(name) ? "active" : "";

    el.innerHTML = `
      <div class="wrap">
        <a href="/index.html" class="brand">
          <div class="brand-icon">S</div>
          <span>SheetPilot</span>
        </a>
        <nav>
          <a href="/how-it-works.html" class="${active("how-it-works")}">How It Works</a>
          <a href="/services.html" class="${active("services")}">Services</a>
          <a href="/pricing.html" class="${active("pricing")}">Pricing</a>
          <a href="/case-studies.html" class="${active("case-studies")}">Case Studies</a>
          <a href="/methods.html" class="${active("methods") || active("method-")}">Methods</a>
          <a href="/resources.html" class="${active("resources")}">Resources</a>
        </nav>
        <a href="https://wa.me/918884406029" target="_blank" rel="noopener noreferrer" class="btn-whatsapp">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" style="margin-right:2px"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.455L0 24zm6.59-4.846c1.6.95 2.766 1.498 4.796 1.499 5.228.002 9.488-4.254 9.49-9.487.001-2.534-.985-4.919-2.78-6.717A9.39 9.39 0 0 0 12.012 1.76c-5.233 0-9.494 4.257-9.496 9.49-.001 1.947.501 3.23 1.488 4.78l-1.002 3.65 3.655-.956zM17.47 14.6c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/></svg>
          WhatsApp Us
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
              <div class="brand-icon">S</div>
              <span>SheetPilot</span>
            </a>
            <p class="footer-desc">
              Done-for-you Google Sheets automation for Bangalore SMEs. Runs on Google's free infrastructure forever.
            </p>
            <a href="https://wa.me/918884406029" target="_blank" rel="noopener noreferrer" class="btn-whatsapp">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" style="margin-right:2px"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.455L0 24zm6.59-4.846c1.6.95 2.766 1.498 4.796 1.499 5.228.002 9.488-4.254 9.49-9.487.001-2.534-.985-4.919-2.78-6.717A9.39 9.39 0 0 0 12.012 1.76c-5.233 0-9.494 4.257-9.496 9.49-.001 1.947.501 3.23 1.488 4.78l-1.002 3.65 3.655-.956zM17.47 14.6c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/></svg>
              WhatsApp Us
            </a>
          </div>

          <!-- Col 2 -->
          <div>
            <p class="footer-col-title">Product</p>
            <ul class="footer-links">
              <li><a href="/how-it-works.html" class="${active("how-it-works")}">How It Works</a></li>
              <li><a href="/services.html" class="${active("services")}">Services</a></li>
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
              <p>support@sheetpilot.in</p>
              <p>+91 888 440 6029</p>
            </div>
          </div>
        </div>

        <div class="footer-bottom">
          <p>&copy; 2026 SheetPilot. All rights reserved. Bengaluru, India.</p>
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

  function renderChatWidget() {
    // Prevent rendering duplicate chat widgets if it's already there
    if (document.getElementById("sp-chat-widget")) return;

    const btn = document.createElement("a");
    btn.id = "sp-chat-widget";
    btn.className = "chat-widget-btn";
    btn.href = "https://wa.me/918884406029";
    btn.target = "_blank";
    btn.rel = "noopener noreferrer";
    btn.ariaLabel = "Chat on WhatsApp";
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
        <path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z"/>
      </svg>
    `;
    document.body.appendChild(btn);
  }
})();
