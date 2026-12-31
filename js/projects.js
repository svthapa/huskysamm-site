document.addEventListener('DOMContentLoaded', () => {
  const compGrid = document.getElementById('completed-projects-grid');
  const upGrid = document.getElementById('upcoming-projects-grid');
  if (!compGrid && !upGrid) return;

  // Coach Mode: localhost only (hidden on live domain)
  const COACH_KEY = 'huskysamm'; // change to your own key
  const params = new URLSearchParams(window.location.search);
  const isLocal = ['localhost', '127.0.0.1', '::1', '0.0.0.0'].includes(window.location.hostname);
  const hasKey = params.get('coach') === COACH_KEY;

  if (hasKey) {
    try { sessionStorage.setItem('huskysamm_coach', '1'); } catch (e) {}
    if (window.history.replaceState) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }

  let savedSession = false;
  try { savedSession = sessionStorage.getItem('huskysamm_coach') === '1'; } catch (e) {}

  const isCoach = isLocal || hasKey || savedSession;
  if (isCoach) {
    document.querySelectorAll('.coach-only').forEach((el) => {
      el.style.display = el.tagName === 'DIV' ? 'flex' : 'inline-flex';
    });
  }


  const STORAGE_KEY = 'huskysamm_projects_drafts_v1';
  let serverData = { last_updated: '', completed: [], upcoming: [] };
  let projectsData = { last_updated: '', completed: [], upcoming: [] };
  let editingRef = null;

  const escapeHtml = (str) =>
    String(str || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  const showToast = (msg) => {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => el.classList.remove('show'), 3400);
  };

  const persist = () => {
    projectsData.last_updated = new Date().toISOString().slice(0, 10);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(projectsData)); } catch (err) {}
  };

  const modal = document.getElementById('project-studio-modal');
  const form = document.getElementById('add-project-form');
  const modalHeading = modal?.querySelector('.modal-bar strong');
  const submitBtn = form?.querySelector('button[type="submit"]');

  const openModalForAdd = () => {
    editingRef = null;
    form?.reset();
    if (modalHeading) modalHeading.textContent = 'Coach Studio — Add Project';
    if (submitBtn) submitBtn.textContent = 'Add Project to Preview →';
    modal?.classList.add('open');
  };

  const openModalForEdit = (status, id) => {
    const item = (projectsData[status] || []).find((pr) => pr.id === id);
    if (!item) return;
    editingRef = { status, id };
    document.getElementById('pr-title').value = item.title || '';
    document.getElementById('pr-status').value = status;
    document.getElementById('pr-badge').value = item.badge || '';
    document.getElementById('pr-metric').value = item.metric || '';
    document.getElementById('pr-image').value = item.image || '';
    document.getElementById('pr-desc').value = item.description || '';
    if (modalHeading) modalHeading.textContent = 'Coach Studio — Edit Project';
    if (submitBtn) submitBtn.textContent = 'Save Project Changes →';
    modal?.classList.add('open');
  };

  const renderCard = (pr, status) => `
    <article class="card">
      ${pr.image ? `<div class="card-img ${pr.contain ? 'contain' : ''}"><img src="${escapeHtml(pr.image)}" alt="${escapeHtml(pr.title)}" /></div>` : ''}
      <div class="card-body">
        <span class="tag ${pr.accent === 'forest' ? 'tag-forest' : ''}">${escapeHtml(pr.badge)}</span>
        <h3>${escapeHtml(pr.title)}</h3>
        <p>${escapeHtml(pr.description)}</p>
        ${(pr.metric || isCoach) ? `
          <div class="card-footer">
            <span class="mono" style="font-size:0.76rem; color:${status === 'completed' ? 'var(--accent)' : 'var(--ink)'}; font-weight:700;">${escapeHtml(pr.metric || '')}</span>
            ${isCoach ? `
              <div style="display:flex; gap:6px;">
                <button class="btn btn-outline btn-sm edit-project-btn" data-status="${status}" data-id="${escapeHtml(pr.id)}" type="button">Edit</button>
                ${status === 'upcoming' ? `<button class="btn btn-ghost btn-sm remove-upcoming-btn" data-id="${escapeHtml(pr.id)}" type="button">Remove</button>` : ''}
              </div>
            ` : ''}
          </div>
        ` : ''}
      </div>
    </article>
  `;

  const render = () => {
    if (compGrid) {
      compGrid.innerHTML = (projectsData.completed || []).map((pr) => renderCard(pr, 'completed')).join('');
    }
    if (upGrid) {
      const upcoming = projectsData.upcoming || [];
      upGrid.innerHTML = upcoming.length
        ? upcoming.map((pr) => renderCard(pr, 'upcoming')).join('')
        : '<div class="card" style="grid-column:1/-1;"><div class="card-body"><p style="margin:0;">No upcoming projects listed right now.</p></div></div>';
    }
  };

  document.body.addEventListener('click', (e) => {
    if (!isCoach) return;
    const editBtn = e.target.closest('.edit-project-btn');
    if (editBtn) {
      openModalForEdit(editBtn.dataset.status, editBtn.dataset.id);
      return;
    }
    const removeBtn = e.target.closest('.remove-upcoming-btn');
    if (removeBtn) {
      const target = (projectsData.upcoming || []).find((pr) => pr.id === removeBtn.dataset.id);
      if (!target) return;
      if (!window.confirm(`Remove "${target.title}" from Upcoming Projects?`)) return;

      projectsData.upcoming = (projectsData.upcoming || []).filter((pr) => pr.id !== removeBtn.dataset.id);
      persist();
      render();
      showToast('Upcoming project removed. Click Download projects.json to save.');
    }
  });

  fetch('data/projects.json')
    .then((r) => r.json())
    .then((data) => {
      serverData = data;
      try {
        const local = isCoach ? localStorage.getItem(STORAGE_KEY) : null;
        projectsData = local ? JSON.parse(local) : JSON.parse(JSON.stringify(data));
      } catch (e) {
        projectsData = JSON.parse(JSON.stringify(data));
      }
      render();
    });

  document.getElementById('open-project-studio-btn')?.addEventListener('click', openModalForAdd);
  document.getElementById('close-project-studio-modal')?.addEventListener('click', () => modal?.classList.remove('open'));
  modal?.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('open'); });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const newStatus = document.getElementById('pr-status').value;
    const updatedItem = {
      id: editingRef ? editingRef.id : 'proj-' + Date.now(),
      title: document.getElementById('pr-title').value.trim(),
      badge: document.getElementById('pr-badge').value.trim(),
      metric: document.getElementById('pr-metric').value.trim(),
      image: document.getElementById('pr-image').value.trim(),
      description: document.getElementById('pr-desc').value.trim(),
      accent: newStatus === 'upcoming' ? 'orange' : 'forest'
    };

    if (editingRef) {
      const prevList = projectsData[editingRef.status] || [];
      if (editingRef.status === newStatus) {
        const idx = prevList.findIndex((pr) => pr.id === editingRef.id);
        if (idx !== -1) prevList[idx] = { ...prevList[idx], ...updatedItem };
      } else {
        projectsData[editingRef.status] = prevList.filter((pr) => pr.id !== editingRef.id);
        projectsData[newStatus] = projectsData[newStatus] || [];
        projectsData[newStatus].unshift(updatedItem);
      }
      showToast('Project updated! Click Download projects.json to save.');
    } else {
      projectsData[newStatus] = projectsData[newStatus] || [];
      projectsData[newStatus].unshift(updatedItem);
      showToast('Project added! Click Download projects.json to save.');
    }

    editingRef = null;
    persist();
    render();
    form.reset();
    modal?.classList.remove('open');
  });

  document.getElementById('export-projects-btn')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(projectsData, null, 2) + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'projects.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded projects.json — replace data/projects.json in your repo.');
  });

  document.getElementById('reset-projects-btn')?.addEventListener('click', () => {
    try { localStorage.removeItem(STORAGE_KEY); } catch (err) {}
    projectsData = JSON.parse(JSON.stringify(serverData));
    render();
    showToast('Reset to repo data/projects.json.');
  });
});
