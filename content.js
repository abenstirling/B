// ── Inject base CSS immediately (synchronous, no storage needed) ────────────
// This runs at document_start before any paint, so nothing flashes.
(function injectBaseCSS() {
  const style = document.createElement('style');
  style.id = 'bitter-base-css';
  style.textContent = `
    [data-testid="sidebarColumn"] { display: none !important; }
    header[role="banner"] nav { display: none !important; }
    a[aria-label="X"], a[aria-label="Twitter"] { display: none !important; }
    [data-testid="SideNav_AccountSwitcher_Button"] { display: none !important; }
    [data-testid="SideNav_NewTweet_Button"] { display: none !important; }
    [data-testid="GrokDrawer"], [data-testid="DMDrawer"],
    [data-testid="chat-drawer-root"],
    [aria-label="Grok actions"], [aria-label="New message"] { display: none !important; }
    [data-testid="like"], [data-testid="unlike"],
    [data-testid="retweet"], [data-testid="unretweet"],
    [data-testid="reply"], [data-testid="analyticsButton"],
    [data-testid="bookmark"],
    a[aria-label*="View post analytics"],
    button[aria-label="Share post"] { display: none !important; }
    a[href$="/likes"], a[href$="/retweets"],
    a[href$="/retweets/with_comments"] { display: none !important; }
    a[href$="/followers"], a[href$="/following"],
    a[href*="/verified_followers"] { display: none !important; }
    [data-testid="badge"] { display: none !important; }
    [data-testid="UserCell"], [data-testid="who-to-follow"],
    a[href^="/i/connect_people"] { display: none !important; }
    [data-testid="cellInnerDiv"]:has(h2[role="heading"]) { display: none !important; }
    [data-testid="app-bar-back"], button[aria-label="Search"] { display: none !important; }
    div[role="status"] { display: none !important; }
    [data-testid="editProfileButton"] { display: none !important; }
    [data-testid="shoppingBagIcon"], [data-testid="UserVerifiedBanner"],
    a[href="/i/premium_sign_up"] { display: none !important; }
    a[data-testid="UserJoinDate"] { display: none !important; }
    #bitter-post-btn {
      display: inline-flex; align-items: center; justify-content: center;
      background-color: #fff; color: #000; border-radius: 9999px;
      padding: 0 20px; height: 36px; font-weight: 700; font-size: 15px;
      cursor: pointer; border: none;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    }
    #bitter-post-btn:hover { background-color: #e7e9ea; }
  `;
  (document.head || document.documentElement).appendChild(style);
})();

// ── Load username then apply username-dependent rules + behavior ─────────────
chrome.storage.sync.get({ username: 'abenstirling' }, ({ username: USERNAME }) => {

  function isAllowed() {
    return location.pathname.startsWith(`/${USERNAME}`);
  }

  if (!isAllowed()) {
    location.replace(`https://x.com/${USERNAME}`);
    return;
  }

  // Profile tabs rule needs the username
  const tabStyle = document.createElement('style');
  tabStyle.id = 'bitter-tabs-css';
  tabStyle.textContent = `
    nav[aria-label="Profile timelines"] a:not([href$="/${USERNAME}"]) { display: none !important; }
  `;
  (document.head || document.documentElement).appendChild(tabStyle);

  // ── Hide sticky header (finds position:sticky ancestor of back button) ──────
  function hideStickyHeader() {
    const backBtn = document.querySelector('[data-testid="app-bar-back"]');
    if (!backBtn) return;
    let el = backBtn.parentElement;
    while (el && el !== document.body) {
      if (window.getComputedStyle(el).position === 'sticky') {
        el.style.setProperty('display', 'none', 'important');
        return;
      }
      el = el.parentElement;
    }
  }

  // ── Inject Post button near Edit Profile area ─────────────────────────────
  function injectPostButton() {
    if (document.getElementById('bitter-post-btn')) return;
    const actionsArea = document.querySelector('[data-testid="userActions"], [data-testid="editProfileButton"]');
    if (!actionsArea) return;
    const container = actionsArea.closest('div[style], div[class]') || actionsArea.parentElement;
    if (!container) return;
    const btn = document.createElement('button');
    btn.id = 'bitter-post-btn';
    btn.textContent = 'Post';
    btn.addEventListener('click', () => {
      const composeBtn = document.querySelector('a[href="/compose/post"]');
      if (composeBtn) composeBtn.click();
      else location.href = 'https://x.com/compose/post';
    });
    container.appendChild(btn);
  }

  // ── Hide "Get verified" banners by text ───────────────────────────────────
  function hideVerifiedBanners() {
    document.querySelectorAll('span, div').forEach(el => {
      if (el.children.length > 0) return;
      const text = el.textContent;
      if (!text) return;
      if (text.includes("aren't verified") || text.includes("Get verified") || text.includes("isn't verified")) {
        let target = el;
        while (target.parentElement && target.parentElement.childElementCount === 1 && target.parentElement !== document.body) {
          target = target.parentElement;
        }
        target.style.setProperty('display', 'none', 'important');
      }
    });
  }

  let debounceTimer;
  const observer = new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      hideStickyHeader();
      injectPostButton();
      hideVerifiedBanners();
    }, 50);
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  // ── SPA navigation interception ───────────────────────────────────────────
  const origPush = history.pushState.bind(history);
  const origReplace = history.replaceState.bind(history);

  function onNavigate() {
    if (!isAllowed()) {
      location.replace(`https://x.com/${USERNAME}`);
    }
  }

  history.pushState = (...args) => { origPush(...args); onNavigate(); };
  history.replaceState = (...args) => { origReplace(...args); onNavigate(); };
  window.addEventListener('popstate', onNavigate);

});
