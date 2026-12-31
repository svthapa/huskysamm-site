document.addEventListener('DOMContentLoaded', () => {
  // Shared Footer (maintained in one place)
  const footerSlot = document.getElementById('site-footer');
  if (footerSlot) {
    footerSlot.innerHTML = `
      <footer class="site-footer">
        <div class="container footer-inner">
          <div>
            <strong style="color: #fff;">HUSKYSAMM</strong> • Anyone can do hard things.
          </div>
          <div class="footer-links">
            <a href="https://instagram.com/husky_samm" target="_blank" rel="noopener" class="social-link" aria-label="Instagram">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
              </svg>
              <span>Instagram</span>
            </a>
            <a href="https://strava.app.link/UAhdm0Olf9b" target="_blank" rel="noopener" class="social-link" aria-label="Strava">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066l-2.084 4.116zm-7.008-5.599l2.836 5.598h4.172L10.463 0l-7 13.828h4.169l2.747-5.483z"/>
              </svg>
              <span>Strava</span>
            </a>
            <a href="mailto:sam@huskysamm.com" class="social-link">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="2" y="4" width="20" height="16" rx="2"></rect>
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>
              </svg>
              <span>sam@huskysamm.com</span>
            </a>
          </div>
        </div>
      </footer>
    `;
  }

  // Highlight active navigation link
  const path = window.location.pathname.replace(/\/index\.html$/, '').replace(/\/$/, '') || '/';
  document.querySelectorAll('.nav-links a[data-page]').forEach((link) => {
    const page = link.dataset.page;
    const isHome = page === 'index' && path === '/';
    const isMatch = isHome || path === '/' + page || path.endsWith('/' + page) || path.endsWith('/' + page + '.html');
    if (isMatch && !link.classList.contains('btn')) {
      link.classList.add('active');
    }
  });

  // Mobile menu toggle
  const toggle = document.querySelector('.nav-toggle');
  const navLinks = document.querySelector('.nav-links');
  if (toggle && navLinks) {
    toggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }

  // Booklet PDF Modal (projects.html)
  const openBtn = document.getElementById('open-booklet');
  const closeBtn = document.getElementById('close-booklet');
  const modal = document.getElementById('booklet-modal');
  if (openBtn && modal) {
    openBtn.addEventListener('click', () => modal.classList.add('open'));
    closeBtn?.addEventListener('click', () => modal.classList.remove('open'));
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('open');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') modal.classList.remove('open');
    });
  }

  // Coaching lane pre-selection (coaching.html)
  document.querySelectorAll('.select-discipline-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const select = document.getElementById('discipline');
      if (select && btn.dataset.disc) select.value = btn.dataset.disc;
      document.getElementById('apply')?.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Load Race Results on results.html
  const resultsBody = document.getElementById('results-body');
  const prGrid = document.getElementById('pr-grid');
  const updatedEl = document.getElementById('last-updated');

  if (resultsBody) {
    fetch('data/results.json')
      .then((res) => res.json())
      .then((data) => {
        if (updatedEl) updatedEl.textContent = `Last synced: ${data.last_updated}`;

        if (prGrid && data.personal_bests) {
          prGrid.innerHTML = data.personal_bests
            .map(
              (pr) => `
              <div class="stat-card">
                <div class="stat-label">${pr.distance}</div>
                <div class="stat-num">${pr.time}</div>
                <div class="stat-sub">${pr.event}</div>
              </div>`
            )
            .join('');
        }

        const hpEl = document.getElementById('highlight-project-card');
        if (hpEl && data.highlight_project) {
          const hp = data.highlight_project;
          hpEl.innerHTML = `
            <div class="card-body" style="display:flex; flex-wrap:wrap; flex-direction:row; justify-content:space-between; align-items:center; gap:20px;">
              <div style="max-width:620px;">
                <span class="tag tag-forest" style="margin-bottom:8px;">Highlight Project${hp.date ? ' • ' + hp.date : ''}</span>
                <h3 style="font-size:1.95rem; color:#fff; margin-bottom:6px;">${hp.title}</h3>
                <p style="color:#C2CAD6; margin-bottom:0;">${hp.description || ''}</p>
              </div>
              <div style="display:flex; align-items:center; gap:18px; flex-wrap:wrap;">
                <div style="text-align:right;">
                  <div class="mono" style="font-size:1.9rem; font-weight:700; color:var(--accent); line-height:1;">${hp.metric || ''}</div>
                  <div class="mono" style="font-size:0.74rem; color:#9BA3B2; text-transform:uppercase; margin-top:4px;">${hp.submetric || ''}</div>
                </div>
                ${hp.link ? `<a href="${hp.link}" class="btn btn-primary btn-sm">View Project →</a>` : ''}
              </div>
            </div>`;
        }

        const allEntries = [
          ...(data.races || []),
          ...(data.projects || []).map((p) => ({ ...p, category: p.category || 'Project' }))
        ].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

        const countAllEl = document.getElementById('race-count-all');
        if (countAllEl) countAllEl.textContent = allEntries.length;

        let currentFilter = 'All';
        const raceSearch = document.getElementById('race-search');

        const renderRows = () => {
          const q = (raceSearch?.value || '').trim().toLowerCase();
          const rows = allEntries.filter((r) => {
            const matchCat = currentFilter === 'All' || r.category === currentFilter;
            const matchQ = !q || `${r.event} ${r.distance} ${r.highlight} ${r.date} ${r.category}`.toLowerCase().includes(q);
            return matchCat && matchQ;
          });

          if (!rows.length) {
            resultsBody.innerHTML = '<tr><td colspan="6">No races or projects match your filter.</td></tr>';
            return;
          }

          resultsBody.innerHTML = rows
            .map(
              (r) => `
              <tr>
                <td class="mono">${r.date}</td>
                <td><strong>${r.event}</strong></td>
                <td><span class="tag ${r.category === 'Triathlon' || r.category === 'Project' ? 'tag-forest' : ''}" style="margin:0;">${r.category}</span></td>
                <td class="mono">${r.distance}</td>
                <td class="mono"><strong>${r.time}</strong></td>
                <td>${r.highlight}</td>
              </tr>`
            )
            .join('');
        };

        renderRows();

        document.querySelectorAll('.filter-btn[data-filter]').forEach((btn) => {
          btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn[data-filter]').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderRows();
          });
        });

        raceSearch?.addEventListener('input', renderRows);
      })
      .catch(() => {
        resultsBody.innerHTML = '<tr><td colspan="6">Unable to load data/results.json.</td></tr>';
      });
  }
});
