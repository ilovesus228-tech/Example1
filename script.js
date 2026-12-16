(() => {
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');
  const topbar = document.querySelector('.topbar');
  const railLinks = [...document.querySelectorAll('.rail-link')];
  const sections = [...document.querySelectorAll('main .page-section[id]')].filter(section =>
    railLinks.some(link => link.getAttribute('href') === `#${section.id}`)
  );
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  menuButton?.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  });

  nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('is-open');
    menuButton?.setAttribute('aria-expanded', 'false');
    menuButton?.setAttribute('aria-label', 'Открыть меню');
  }));


  const backTop = document.querySelector('.back-top');
  backTop?.addEventListener('click', event => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });

  const updateHeader = () => topbar?.classList.toggle('is-scrolled', window.scrollY > 36);
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));
  } else {
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('is-visible'));
  }

  // Section rail: use deterministic scroll-position tracking instead of
  // IntersectionObserver ratios. Ratios can select the wrong section when
  // several differently-sized sections are visible at the same time.
  const railSections = railLinks
    .map(link => ({ link, target: document.querySelector(link.getAttribute('href')) }))
    .filter(item => item.target);

  const setActiveRailItem = targetId => {
    const activeIndex = railSections.findIndex(item => item.target.id === targetId);
    if (activeIndex < 0) return;

    railSections.forEach((item, index) => {
      const active = index === activeIndex;
      item.link.classList.toggle('is-active', active);
      if (active) item.link.setAttribute('aria-current', 'location');
      else item.link.removeAttribute('aria-current');
    });

    const progress = railSections.length > 1
      ? (activeIndex / (railSections.length - 1)) * 100
      : 0;
    document.querySelector('.section-rail')?.style.setProperty('--rail-progress', `${progress}%`);
  };

  let scrollTicking = false;
  const updateActiveRailItem = () => {
    scrollTicking = false;
    if (!railSections.length) return;

    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;

    // Keep the final destination active at the very bottom of the page.
    if (maxScroll > 0 && scrollTop >= maxScroll - 24) {
      setActiveRailItem(railSections[railSections.length - 1].target.id);
      return;
    }

    // The marker follows the section that has reached the reading line
    // below the fixed header. This remains stable for short and long sections.
    const headerHeight = topbar?.getBoundingClientRect().height || 0;
    const readingLine = scrollTop + headerHeight + Math.min(110, window.innerHeight * 0.22);
    let current = railSections[0];

    for (const item of railSections) {
      const sectionTop = item.target.getBoundingClientRect().top + scrollTop;
      if (sectionTop <= readingLine) current = item;
      else break;
    }

    setActiveRailItem(current.target.id);
  };

  const requestRailUpdate = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(updateActiveRailItem);
  };

  railSections.forEach(({ link, target }) => {
    link.addEventListener('click', event => {
      // Preserve modified clicks, but handle normal in-page navigation here
      // so the active state and scroll destination stay in sync.
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();

      const headerHeight = topbar?.getBoundingClientRect().height || 0;
      const targetTop = target.id === 'hero'
        ? 0
        : Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerHeight);

      try {
        history.pushState(null, '', `#${target.id}`);
      } catch (_) {
        // Some browsers restrict History API updates when opened from file://.
      }
      setActiveRailItem(target.id);
      window.scrollTo({
        top: targetTop,
        behavior: reduceMotion ? 'auto' : 'smooth'
      });
    });
  });

  window.addEventListener('scroll', requestRailUpdate, { passive: true });
  window.addEventListener('resize', requestRailUpdate, { passive: true });
  window.addEventListener('pageshow', requestRailUpdate);
  window.addEventListener('popstate', requestRailUpdate);
  window.addEventListener('hashchange', requestRailUpdate);
  updateActiveRailItem();

  const form = document.getElementById('booking-form');
  form?.addEventListener('submit', event => {
    event.preventDefault();
    const formData = new FormData(form);
    const name = String(formData.get('name') || '').trim();
    const phone = String(formData.get('phone') || '').trim();
    const status = form.querySelector('.form-status');
    if (!name || !phone) return;
    status.textContent = `Спасибо, ${name}! Форма работает в демонстрационном режиме. Для получения заявок подключите CRM или серверную обработку.`;
    form.reset();
  });
})();
