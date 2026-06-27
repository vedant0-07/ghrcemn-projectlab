/* ============================================================
   main.js — Global JS: Navbar, Auth UI, Animations, Shared Logic
   GHRCEMN ETC Project Lab Dashboard
   ============================================================ */

'use strict';

// ── Navbar Init ───────────────────────────────────────────────
function initNavbar() {
  const navbar     = qs('.navbar');
  const hamburger  = qs('#hamburger');
  const mobileMenu = qs('#mobile-menu');

  // Scroll effect
  if (navbar) {
    window.addEventListener('scroll', () => {
      navbar.classList.toggle('scrolled', window.scrollY > 20);
    }, { passive: true });
  }

  // Hamburger toggle
  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('open');
      mobileMenu.classList.toggle('open');
    });
    mobileMenu.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        hamburger.classList.remove('open');
        mobileMenu.classList.remove('open');
      });
    });
    document.addEventListener('click', e => {
      if (navbar && !navbar.contains(e.target) && !mobileMenu.contains(e.target)) {
        hamburger.classList.remove('open');
        mobileMenu.classList.remove('open');
      }
    });
  }

  // Active link highlight
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  qsa('.nav-link').forEach(link => {
    const href = link.getAttribute('href') || '';
    if (href === currentPage || (currentPage === '' && href === 'index.html')) {
      link.classList.add('active');
    }
  });

  // Update auth UI (wait for Firebase auth to resolve)
  auth.onAuthStateChanged(async user => {
    if (user) {
      currentUser = user;
      if (!currentUserRole) currentUserRole = await getUserRole(user.uid);
    }
    updateNavbarAuth();
  });

  initScrollAnimations();
}

// ── Scroll Animations ─────────────────────────────────────────
function initScrollAnimations() {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  qsa('.animate-fade-in-up').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(24px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(el);
  });
}

// ── Ticker / Live Feed Banner ─────────────────────────────────
async function initTicker() {
  const ticker = qs('#live-ticker-content');
  if (!ticker) return;
  try {
    const channels = await getAllChannels();
    if (!channels.length) {
      ticker.textContent = '📡 No channels configured — Login and add your first IoT project';
      return;
    }
    const items = [];
    for (const ch of channels.slice(0, 5)) {
      try {
        const data = await fetchFeeds(ch.channelId, ch.apiKey, 1);
        const feed = data.feeds?.[0];
        if (!feed) continue;
        for (let i = 1; i <= ch.fieldCount; i++) {
          const val = feed[`field${i}`];
          if (val !== null && val !== undefined && val !== '') {
            const label = ch.fieldLabels?.[i-1] || `F${i}`;
            items.push(`📡 ${ch.name} — ${label}: ${val}`);
          }
        }
      } catch { /* skip */ }
    }
    if (items.length) {
      ticker.textContent = items.join('   •••   ') + '   •••   ' + items.join('   •••   ');
    }
  } catch { /* non-critical */ }
}

// ── Stats Bar ─────────────────────────────────────────────────
// (updateStatsBar is now in storage.js as async — called from pages)

// ── Confirm Dialog ─────────────────────────────────────────────
function confirmAction(message) {
  return window.confirm(message);
}
