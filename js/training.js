document.addEventListener('DOMContentLoaded', () => {
  const plansGrid = document.getElementById('plans-grid');
  const tipsGrid = document.getElementById('tips-grid');
  const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  const params = new URLSearchParams(window.location.search);
  const isCoach = isLocal || params.get('coach') === 'huskysamm';

  if (isCoach) {
    document.querySelectorAll('.coach-only').forEach((el) => {
      el.style.display = el.tagName === 'DIV' ? 'flex' : 'inline-flex';
    });
  }

  if (!plansGrid && !tipsGrid) return;

  const STORAGE_KEY = 'huskysamm_training_drafts_v1';
  let serverData = { last_updated: '', plans: [], tips: [] };
  let trainingData = { last_updated: '', plans: [], tips: [] };
  let activePlanFilter = 'All';
  let activeTipFilter = 'All';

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

  const renderPlans = () => {
    const q = (document.getElementById('plan-search')?.value || '').trim().toLowerCase();
    const countEl = document.getElementById('count-plans');
    if (countEl) countEl.textContent = trainingData.plans.length;

    const filtered = trainingData.plans.filter((p) => {
      const matchCat = activePlanFilter === 'All' || p.discipline === activePlanFilter;
      const matchQ = !q || `${p.title} ${p.summary} ${p.discipline} ${p.target}`.toLowerCase().includes(q);
      return matchCat && matchQ;
    });

    if (!filtered.length) {
      plansGrid.innerHTML = '<div class="card" style="grid-column:1/-1;"><div class="card-body"><p style="margin:0;">No plans match your filter.</p></div></div>';
      return;
    }

    plansGrid.innerHTML = filtered.map((p) => `
      <article class="card">
        <div class="card-body">
          <span class="tag ${p.discipline === 'Triathlon' ? 'tag-forest' : ''}">${escapeHtml(p.discipline)} • ${escapeHtml(p.level)}</span>
          <h3>${escapeHtml(p.title)}</h3>
          <p>${escapeHtml(p.summary)}</p>
          <div class="plan-meta-row">
            <div><span>Duration</span><strong>${escapeHtml(p.duration)}</strong></div>
            <div><span>Weekly Load</span><strong>${escapeHtml(p.volume)}</strong></div>
            <div><span>Target</span><strong>${escapeHtml(p.target || 'Custom')}</strong></div>
          </div>
          <div class="card-footer">
            <span class="mono" style="font-size:0.75rem; color:var(--muted);">${(p.week || []).length}-Day Sample Week</span>
            <button class="btn btn-primary btn-sm open-plan-btn" data-id="${escapeHtml(p.id)}" type="button">Inspect Full Plan →</button>
          </div>
        </div>
      </article>
    `).join('');
  };

  const renderTips = () => {
    const q = (document.getElementById('tip-search')?.value || '').trim().toLowerCase();
    const countEl = document.getElementById('count-tips');
    if (countEl) countEl.textContent = trainingData.tips.length;

    const filtered = trainingData.tips.filter((t) => {
      const matchCat = activeTipFilter === 'All' || t.category === activeTipFilter;
      const matchQ = !q || `${t.title} ${t.takeaway} ${t.body} ${t.category}`.toLowerCase().includes(q);
      return matchCat && matchQ;
    });

    if (!filtered.length) {
      tipsGrid.innerHTML = '<div class="card" style="grid-column:1/-1;"><div class="card-body"><p style="margin:0;">No tips match your filter.</p></div></div>';
      return;
    }

    tipsGrid.innerHTML = filtered.map((t) => `
      <article class="card">
        <div class="card-body">
          <span class="tag ${t.category === 'Fueling' ? 'tag-forest' : ''}">${escapeHtml(t.category)} • ${escapeHtml(t.readTime)}</span>
          <h3>${escapeHtml(t.title)}</h3>
          <div class="tip-takeaway"><strong>Key Rule:</strong> ${escapeHtml(t.takeaway)}</div>
          <div class="card-footer">
            <span class="mono" style="font-size:0.74rem; color:var(--muted);">${escapeHtml(t.date)}</span>
            <button class="btn btn-outline btn-sm open-tip-btn" data-id="${escapeHtml(t.id)}" type="button">Read Full Note →</button>
          </div>
        </div>
      </article>
    `).join('');
  };

  const openDetailModal = (title, html) => {
    document.getElementById('detail-modal-title').textContent = title;
    document.getElementById('detail-modal-body').innerHTML = html;
    document.getElementById('detail-modal').classList.add('open');
  };

  // Fetch data/training.json
  fetch('data/training.json')
    .then((r) => r.json())
    .then((data) => {
      serverData = data;
      try {
        const local = localStorage.getItem(STORAGE_KEY);
        trainingData = local ? JSON.parse(local) : JSON.parse(JSON.stringify(data));
      } catch (e) {
        trainingData = JSON.parse(JSON.stringify(data));
      }
      renderPlans();
      renderTips();
    })
    .catch(() => {
      plansGrid.innerHTML = '<div class="card"><div class="card-body"><p>Unable to load data/training.json (serve via Live Server or GitHub Pages).</p></div></div>';
    });

  // Hub Tabs
  document.querySelectorAll('.hub-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.hub-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.dataset.hubTab;
      ['plans', 'tips', 'calculator'].forEach((k) => {
        const panel = document.getElementById('hub-panel-' + k);
        if (panel) panel.style.display = k === target ? 'block' : 'none';
      });
    });
  });

  // Filters
  document.querySelectorAll('[data-plan-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-plan-filter]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activePlanFilter = btn.dataset.planFilter;
      renderPlans();
    });
  });
  document.getElementById('plan-search')?.addEventListener('input', renderPlans);

  document.querySelectorAll('[data-tip-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-tip-filter]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeTipFilter = btn.dataset.tipFilter;
      renderTips();
    });
  });
  document.getElementById('tip-search')?.addEventListener('input', renderTips);

  // Delegated Plan/Tip Modal Open
  document.body.addEventListener('click', (e) => {
    const pBtn = e.target.closest('.open-plan-btn');
    if (pBtn) {
      const plan = trainingData.plans.find((p) => p.id === pBtn.dataset.id);
      if (!plan) return;
      const daysHtml = (plan.week || []).map((line) => {
        const parts = line.split(':');
        const day = parts.length > 1 ? parts[0].trim() : 'Session';
        const desc = parts.length > 1 ? parts.slice(1).join(':').trim() : line;
        return `<div class="day-chip"><strong>${escapeHtml(day)}</strong><span>${escapeHtml(desc)}</span></div>`;
      }).join('');
      openDetailModal(plan.title, `
        <span class="tag ${plan.discipline === 'Triathlon' ? 'tag-forest' : ''}">${escapeHtml(plan.discipline)} • ${escapeHtml(plan.level)} • ${escapeHtml(plan.duration)}</span>
        <p style="color:var(--muted); margin-bottom:16px;">${escapeHtml(plan.summary)}</p>
        <div class="plan-meta-row">
          <div><span>Duration</span><strong>${escapeHtml(plan.duration)}</strong></div>
          <div><span>Weekly Load</span><strong>${escapeHtml(plan.volume)}</strong></div>
          <div><span>Goal</span><strong>${escapeHtml(plan.target || 'Custom')}</strong></div>
        </div>
        <h3 style="font-size:1.4rem; margin:18px 0 6px;">Sample Weekly Microcycle</h3>
        <div class="week-grid">${daysHtml}</div>
        <div style="margin-top:22px; padding-top:16px; border-top:1px solid var(--border); display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px;">
          <span style="font-size:0.86rem; color:var(--muted);">Want this plan tailored to your pace and lifting schedule?</span>
          <a href="/coaching#apply" class="btn btn-primary btn-sm">Customize with 1-on-1 Coaching →</a>
        </div>
      `);
      return;
    }

    const tBtn = e.target.closest('.open-tip-btn');
    if (tBtn) {
      const tip = trainingData.tips.find((t) => t.id === tBtn.dataset.id);
      if (!tip) return;
      openDetailModal(tip.title, `
        <span class="tag ${tip.category === 'Fueling' ? 'tag-forest' : ''}">${escapeHtml(tip.category)} • ${escapeHtml(tip.readTime)} • ${escapeHtml(tip.date)}</span>
        <div class="tip-takeaway" style="margin-top:8px;"><strong>Key Rule:</strong> ${escapeHtml(tip.takeaway)}</div>
        <p style="font-size:0.98rem; line-height:1.75; margin-top:14px;">${escapeHtml(tip.body)}</p>
        <div style="margin-top:22px; padding-top:14px; border-top:1px solid var(--border); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <span class="mono" style="font-size:0.78rem; color:var(--muted);">— Coach Sam Thapa (@huskysamm)</span>
          <a href="/coaching#apply" class="btn btn-dark btn-sm">Work With Sam →</a>
        </div>
      `);
    }
  });

  // Modals close
  const detailModal = document.getElementById('detail-modal');
  const studioModal = document.getElementById('studio-modal');
  document.getElementById('close-detail-modal')?.addEventListener('click', () => detailModal.classList.remove('open'));
  detailModal?.addEventListener('click', (e) => { if (e.target === detailModal) detailModal.classList.remove('open'); });
  document.getElementById('open-studio-btn')?.addEventListener('click', () => studioModal.classList.add('open'));
  document.getElementById('close-studio-modal')?.addEventListener('click', () => studioModal.classList.remove('open'));
  studioModal?.addEventListener('click', (e) => { if (e.target === studioModal) studioModal.classList.remove('open'); });

  // Coach Studio tabs & forms
  document.getElementById('studio-tab-plan')?.addEventListener('click', () => {
    document.getElementById('studio-tab-plan').classList.add('active');
    document.getElementById('studio-tab-tip').classList.remove('active');
    document.getElementById('add-plan-form').style.display = 'block';
    document.getElementById('add-tip-form').style.display = 'none';
  });
  document.getElementById('studio-tab-tip')?.addEventListener('click', () => {
    document.getElementById('studio-tab-tip').classList.add('active');
    document.getElementById('studio-tab-plan').classList.remove('active');
    document.getElementById('add-tip-form').style.display = 'block';
    document.getElementById('add-plan-form').style.display = 'none';
  });

  document.getElementById('add-plan-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const weekLines = document.getElementById('p-week').value.split('\n').map((l) => l.trim()).filter(Boolean);
    trainingData.plans.unshift({
      id: 'plan-' + Date.now(),
      title: document.getElementById('p-title').value.trim(),
      discipline: document.getElementById('p-discipline').value,
      level: document.getElementById('p-level').value,
      duration: document.getElementById('p-duration').value.trim(),
      volume: document.getElementById('p-volume').value.trim(),
      target: document.getElementById('p-target').value.trim() || 'Custom Goal',
      summary: document.getElementById('p-summary').value.trim(),
      week: weekLines
    });
    trainingData.last_updated = new Date().toISOString().slice(0, 10);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(trainingData)); } catch (err) {}
    renderPlans();
    e.target.reset();
    studioModal.classList.remove('open');
    showToast('Plan added! Click Export training.json to save to your repo.');
  });

  document.getElementById('add-tip-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    trainingData.tips.unshift({
      id: 'tip-' + Date.now(),
      title: document.getElementById('t-title').value.trim(),
      category: document.getElementById('t-category').value,
      readTime: document.getElementById('t-read').value.trim() || '3 min read',
      date: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      takeaway: document.getElementById('t-takeaway').value.trim(),
      body: document.getElementById('t-body').value.trim()
    });
    trainingData.last_updated = new Date().toISOString().slice(0, 10);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(trainingData)); } catch (err) {}
    renderTips();
    e.target.reset();
    studioModal.classList.remove('open');
    document.querySelector('[data-hub-tab="tips"]')?.click();
    showToast('Tip added! Click Export training.json to save to your repo.');
  });

  // Export JSON download
  document.getElementById('export-json-btn')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(trainingData, null, 2) + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'training.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded training.json — replace data/training.json in your repo!');
  });

  document.getElementById('reset-training-btn')?.addEventListener('click', () => {
    try { localStorage.removeItem(STORAGE_KEY); } catch (err) {}
    trainingData = JSON.parse(JSON.stringify(serverData));
    renderPlans();
    renderTips();
    showToast('Reset to repo data/training.json.');
  });

  // Pace Calculator
  const fmtTime = (totalSec) => {
    const s = Math.max(0, Math.round(totalSec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
  };

  const updateCalc = () => {
    const dist = parseFloat(document.getElementById('calc-distance')?.value) || 26.2188;
    const hrs = Math.max(0, parseInt(document.getElementById('calc-hrs')?.value, 10) || 0);
    const min = Math.max(0, parseInt(document.getElementById('calc-min')?.value, 10) || 0);
    const sec = Math.max(0, parseInt(document.getElementById('calc-sec')?.value, 10) || 0);
    const totalSec = hrs * 3600 + min * 60 + sec;
    if (totalSec <= 0) return;

    const secPerMi = totalSec / dist;
    const secPerKm = secPerMi / 1.609344;
    document.getElementById('out-pace-mi').textContent = `${fmtTime(secPerMi)} /mi`;
    document.getElementById('out-pace-km').textContent = `${fmtTime(secPerKm)} /km`;

    const rows = [
      { label: '5K Checkpoint Split', val: fmtTime(secPerMi * 3.10686), cue: 'Stay relaxed—don’t bank time early' },
      { label: 'Half Marathon Split (13.1 mi)', val: fmtTime(secPerMi * 13.1094), cue: 'Check fueling & electrolyte cadence' },
      { label: 'Easy / Zone 2 Aerobic Range', val: `${fmtTime(secPerMi * 1.18)} – ${fmtTime(secPerMi * 1.32)} /mi`, cue: 'Conversational effort (80% of volume)' },
      { label: 'Threshold / Tempo Estimate', val: `${fmtTime(secPerMi * 0.94)} /mi`, cue: 'Comfortably hard 20–40 min efforts' }
    ];
    document.getElementById('calc-splits-body').innerHTML = rows.map((r) => `
      <tr>
        <td><strong>${r.label}</strong></td>
        <td class="mono" style="color:var(--accent); font-weight:700;">${r.val}</td>
        <td style="color:var(--muted);">${r.cue}</td>
      </tr>
    `).join('');
  };

  ['calc-distance', 'calc-hrs', 'calc-min', 'calc-sec'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', updateCalc);
  });
  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [d, h, m, s] = btn.dataset.preset.split(',');
      document.getElementById('calc-distance').value = d;
      document.getElementById('calc-hrs').value = h;
      document.getElementById('calc-min').value = m;
      document.getElementById('calc-sec').value = s;
      updateCalc();
    });
  });
  updateCalc();
});
