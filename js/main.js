document.addEventListener('DOMContentLoaded', () => {
  // Mobile menu toggle
  const toggle = document.querySelector('.nav-toggle');
  const navLinks = document.querySelector('.nav-links');
  if (toggle && navLinks) {
    toggle.addEventListener('click', () => navLinks.classList.toggle('open'));
  }

  // Booklet PDF Modal
  const openBtn = document.getElementById('open-booklet');
  const closeBtn = document.getElementById('close-booklet');
  const modal = document.getElementById('booklet-modal');
  if (openBtn && modal) {
    openBtn.addEventListener('click', () => modal.classList.add('open'));
    closeBtn.addEventListener('click', () => modal.classList.remove('open'));
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('open');
    });
  }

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

        const renderRows = (filter) => {
          const rows =
            filter === 'All'
              ? data.races
              : data.races.filter((r) => r.category === filter);

          resultsBody.innerHTML = rows
            .map(
              (r) => `
              <tr>
                <td class="mono">${r.date}</td>
                <td><strong>${r.event}</strong></td>
                <td><span class="tag ${r.category === 'Triathlon' ? 'tag-forest' : ''}">${r.category}</span></td>
                <td class="mono">${r.distance}</td>
                <td class="mono"><strong>${r.time}</strong></td>
                <td>${r.highlight}</td>
              </tr>`
            )
            .join('');
        };

        renderRows('All');

        document.querySelectorAll('.filter-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            renderRows(btn.dataset.filter);
          });
        });
      })
      .catch(() => {
        resultsBody.innerHTML = `<tr><td colspan="6">Unable to load results.json (run via Live Server or GitHub Pages).</td></tr>`;
      });
  }
});
