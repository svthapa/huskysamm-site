document.addEventListener('DOMContentLoaded', () => {
  // Highlight active navigation link
  const path = window.location.pathname.replace(/\/$/, '') || '/';
  document.querySelectorAll('.nav-links a[data-page]').forEach((link) => {
    const page = link.dataset.page;
    const isHome = page === 'index' && (path === '/' || path.endsWith('/index.html'));
    const isMatch = isHome || path.endsWith('/' + page) || path.endsWith('/' + page + '.html');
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

        // Render custom highlight_project from results.json if provided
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

        // Combine all races + any separate projects array so "All" shows everything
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
        resultsBody.innerHTML = '<tr><td colspan="6">Unable to load data/results.json (run via Live Server or GitHub Pages).</td></tr>';
      });
  }
});
