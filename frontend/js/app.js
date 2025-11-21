// app.js — UI-only Product Review Manager
// Data lives in localStorage under 'prm_products' and 'prm_reviews'. All actions are UI-only and soft-delete is implemented via flags.

(function(){
  'use strict';

  // Utility helpers
  function uid(prefix='id') { return prefix + '_' + Date.now() + '_' + Math.floor(Math.random()*10000); }
  function save(key, val) { localStorage.setItem(key, JSON.stringify(val)); }
  function load(key){ try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch(e){ return null; } }

  const KEY_PRODUCTS = 'prm_products';
  const KEY_REVIEWS = 'prm_reviews';

  // Initialize if empty
  if (!load(KEY_PRODUCTS)) save(KEY_PRODUCTS, []);
  if (!load(KEY_REVIEWS)) save(KEY_REVIEWS, []);

  // API detection
  let USE_API = false;
  async function detectApi(){
    try {
      const res = await fetch('/api/ping');
      if (!res.ok) return false;
      const json = await res.json();
      return !!json.ok;
    } catch (e){ return false; }
  }

  // Sync from server into localStorage cache (one-way sync for startup)
  async function syncFromServer(){
    try {
      const pRes = await fetch('/api/products');
      if (pRes.ok){
        const products = await pRes.json();
        // controllers may wrap responses; try to detect array
        const arr = Array.isArray(products) ? products : (products.products || products.data || products || []);
        save(KEY_PRODUCTS, arr || []);
      }
      const rRes = await fetch('/api/reviews');
      if (rRes.ok){
        const reviews = await rRes.json();
        const arr = Array.isArray(reviews) ? reviews : (reviews.data || reviews.reviews || reviews || []);
        save(KEY_REVIEWS, arr || []);
      }
    } catch (e){ console.warn('Sync failed', e); }
  }

  // API helpers
  async function apiCreateProduct(obj){
    const res = await fetch('/api/products', { method: 'POST', headers: { 'Content-Type':'application/json' }, body: JSON.stringify(obj) });
    if (!res.ok) throw new Error('Failed to create product');
    const j = await res.json();
    return j.product || j.data || j;
  }
  async function apiUpdateProduct(id, data){
    const res = await fetch(`/api/products/${id}`, { method: 'PUT', headers: { 'Content-Type':'application/json' }, body: JSON.stringify(data) });
    if (!res.ok) throw new Error('Failed to update product');
    const j = await res.json();
    return j.product || j.data || j;
  }
  async function apiToggleHideProduct(id){
    // fetch current product, toggle is_deleted via PUT
    const pRes = await fetch(`/api/products/${id}`);
    if (!pRes.ok) throw new Error('Product not found');
    const prod = await pRes.json();
    // response may be wrapped
    const p = prod.product || prod.data || prod;
    const is_deleted = p.is_deleted ? 0 : 1;
    return apiUpdateProduct(id, { is_deleted });
  }

  async function apiCreateReview(obj){
    const res = await fetch('/api/reviews', { method: 'POST', headers: { 'Content-Type':'application/json' }, body: JSON.stringify(obj) });
    if (!res.ok) throw new Error('Failed to create review');
    const j = await res.json();
    return j.data || j.review || j;
  }

  async function apiUpdateReview(id, data){
    const res = await fetch(`/api/reviews/${id}`, { method: 'PUT', headers: { 'Content-Type':'application/json' }, body: JSON.stringify(data) });
    if (!res.ok) throw new Error('Failed to update review');
    const j = await res.json();
    return j.data || j.review || j;
  }

  async function apiToggleSpam(id){
    // toggle is_spam for review
    const rRes = await fetch(`/api/reviews/${id}`);
    if (!rRes.ok) throw new Error('Review not found');
    const rr = await rRes.json();
    const r = rr.data || rr.review || rr;
    const is_spam = r.is_spam ? 0 : 1;
    const status = is_spam ? 'rejected' : r.status || 'pending';
    return apiUpdateReview(id, { is_spam, status });
  }

  // Public attach: window.PRM for console debugging
  window.PRM = {
    getProducts: () => load(KEY_PRODUCTS) || [],
    getReviews: () => load(KEY_REVIEWS) || []
  };

  // Compute derived fields
  function computeProductStats(productId){
    const reviews = (load(KEY_REVIEWS) || []).filter(r => r.product_id === productId && !r.is_deleted);
    const approved = reviews.filter(r => r.status === 'approved' && !r.is_spam);
    const avg = approved.length ? (approved.reduce((s,r)=>s+r.rating,0)/approved.length) : 0;
    return { reviewsCount: reviews.length, approvedCount: approved.length, avgRating: avg };
  }

  // Dashboard: render products
  function renderProducts(filter='all'){
    const container = document.getElementById('product-list');
    if (!container) return;
    const products = (load(KEY_PRODUCTS) || []).slice().reverse();
    container.innerHTML = '';

    const filtered = products.filter(p => {
      if (filter === 'hidden') return p.is_deleted;
      if (filter === 'active') return !p.is_deleted;
      return true;
    });

    if (filtered.length === 0) {
      container.innerHTML = '<div class="col-12"><div class="alert alert-light">No products yet</div></div>';
      return;
    }

    filtered.forEach(p => {
      const s = computeProductStats(p.id);
      const col = document.createElement('div'); col.className = 'col-md-6';
      col.innerHTML = `
        <div class="product-card d-flex justify-content-between">
          <div>
            <h5 class="mb-1">${escapeHtml(p.name)} ${p.is_deleted ? '<span class="badge badge-hidden ms-2">hidden</span>':''}</h5>
            <div class="small mb-2">${escapeHtml(p.description || '')}</div>
            <div class="small">Avg rating: <span class="stars">${s.avgRating.toFixed(2)}</span> — ${s.reviewsCount} reviews</div>
          </div>
          <div class="text-end">
            <div class="price mb-2">$${Number(p.price||0).toFixed(2)}</div>
            <div class="d-flex flex-column">
              <a class="btn btn-sm btn-outline-primary mb-1" href="product.html?id=${p.id}">View</a>
              <button class="btn btn-sm btn-secondary mb-1 edit-product" data-id="${p.id}">Edit</button>
              <button class="btn btn-sm btn-danger delete-product" data-id="${p.id}">${p.is_deleted? 'Unhide':'Hide'}</button>
            </div>
          </div>
        </div>
      `;
      container.appendChild(col);
    });

    // attach handlers
    container.querySelectorAll('.delete-product').forEach(btn => btn.addEventListener('click', onToggleHideProduct));
    container.querySelectorAll('.edit-product').forEach(btn => btn.addEventListener('click', onEditProduct));
  }

  function onToggleHideProduct(e){
    const id = e.currentTarget.getAttribute('data-id');
    if (USE_API) return apiToggleHideProduct(id).then(()=>renderProducts(currentFilter)).catch(err=>alert('Failed: '+err.message));
    const products = load(KEY_PRODUCTS) || [];
    const p = products.find(x=>x.id===id);
    if (!p) return alert('Product not found');
    p.is_deleted = !p.is_deleted;
    save(KEY_PRODUCTS, products);
    renderProducts(currentFilter);
  }

  // Edit product: simple prompt-based editor for brevity
  function onEditProduct(e){
    // open modal and populate for editing
    const id = e.currentTarget.getAttribute('data-id');
    const products = load(KEY_PRODUCTS) || [];
    const p = products.find(x=>x.id===id);
    if (!p) return alert('Product not found');
    // populate modal
    const modalTitle = document.getElementById('productModalTitle');
    const productIdInput = document.getElementById('product-id');
    const form = document.getElementById('product-form');
    if (!form || !productIdInput || !modalTitle) return;
    productIdInput.value = p.id;
    form.name.value = p.name;
    form.price.value = p.price;
    form.description.value = p.description || '';
    modalTitle.textContent = 'Edit Product';
    const modalEl = document.getElementById('productModal');
    const bs = new bootstrap.Modal(modalEl);
    bs.show();
  }

  // Add product form
  const productForm = document.getElementById('product-form');
  if (productForm){
    productForm.addEventListener('submit', function(ev){
      ev.preventDefault();
      const fd = new FormData(productForm);
      const id = (fd.get('id') || '').toString().trim();
      const products = load(KEY_PRODUCTS) || [];
      const name = (fd.get('name')||'').trim();
      const price = parseFloat(fd.get('price'))||0;
      const description = (fd.get('description')||'').trim();
      if (USE_API) {
        // create or update via API
        (async ()=>{
          try {
            if (id) {
              await apiUpdateProduct(id, { name, price, description });
            } else {
              await apiCreateProduct({ name, price, description });
            }
            // refresh cache
            await syncFromServer();
            renderProducts(currentFilter);
          } catch (err){ alert('API error: '+(err.message||err)); }
        })();
      } else {
        if (id) {
          // edit existing
          const p = products.find(x=>x.id===id);
          if (p) {
            p.name = name;
            p.price = price;
            p.description = description;
            p.updated_at = new Date().toISOString();
          }
        } else {
          // create new
          const obj = { id: uid('p'), name, price, description, created_at: new Date().toISOString(), is_deleted: false };
          products.push(obj);
        }
        save(KEY_PRODUCTS, products);
        renderProducts(currentFilter);
      }
      // close modal regardless
      const modalEl = document.getElementById('productModal');
      const bs = bootstrap.Modal.getInstance(modalEl);
      if (bs) bs.hide();
      // reset form
      productForm.reset();
      document.getElementById('product-id').value = '';
      document.getElementById('productModalTitle').textContent = 'Add Product';
    });
  }

  // Escape helper
  function escapeHtml(s){ return String(s||'').replace(/[&<>'"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"})[c]); }

  // Dashboard counters
  function updateOverview(){
    const products = load(KEY_PRODUCTS) || [];
    const reviews = load(KEY_REVIEWS) || [];
    document.getElementById('total-products').textContent = products.length;
    document.getElementById('total-reviews').textContent = reviews.length;
    document.getElementById('pending-reviews-count').textContent = reviews.filter(r=>r.status==='pending' && !r.is_deleted).length;
    document.getElementById('spam-reviews-count').textContent = reviews.filter(r=>r.is_spam && !r.is_deleted).length;
  }

  // Moderation page rendering
  function renderModeration(){
    const pending = (load(KEY_REVIEWS)||[]).filter(r=>r.status==='pending' && !r.is_deleted);
    const spam = (load(KEY_REVIEWS)||[]).filter(r=>r.is_spam && !r.is_deleted);
    const pendingList = document.getElementById('pending-list');
    const spamList = document.getElementById('spam-list');
    if (pendingList) pendingList.innerHTML = pending.length? pending.map(rCard).join('') : '<div class="alert alert-light">No pending reviews</div>';
    if (spamList) spamList.innerHTML = spam.length? spam.map(rCard).join('') : '<div class="alert alert-light">No spam reviews</div>';
    // attach handlers
    document.querySelectorAll('.approve-btn').forEach(b=>b.addEventListener('click', onApprove));
    document.querySelectorAll('.reject-btn').forEach(b=>b.addEventListener('click', onReject));
    document.querySelectorAll('.spam-btn').forEach(b=>b.addEventListener('click', onSpamToggle));
  }

  function rCard(r){
    return `
      <div class="review-card">
        <div class="d-flex justify-content-between">
          <div>
            <strong>${escapeHtml(r.user_name||'Anonymous')}</strong>
            <div class="small">${escapeHtml(r.review_text||'')}</div>
            <div class="small mt-1">Rating: <span class="stars">${r.rating||0}</span> • Status: <span class="review-status status-${r.status}">${r.status}</span></div>
          </div>
          <div class="text-end">
            <button class="btn btn-sm btn-success approve-btn" data-id="${r.id}">Approve</button>
            <button class="btn btn-sm btn-warning reject-btn" data-id="${r.id}">Reject</button>
            <button class="btn btn-sm btn-outline-danger spam-btn" data-id="${r.id}">${r.is_spam? 'Unspam':'Spam'}</button>
          </div>
        </div>
      </div>
    `;
  }

  function onApprove(e){ toggleReviewStatus(e.currentTarget.getAttribute('data-id'),'approved'); }
  function onReject(e){ toggleReviewStatus(e.currentTarget.getAttribute('data-id'),'rejected'); }
  function onSpamToggle(e){ const id=e.currentTarget.getAttribute('data-id'); if (USE_API) return apiToggleSpam(id).then(()=>{ renderModeration(); updateOverview(); }).catch(err=>alert('Failed: '+err.message)); const reviews=load(KEY_REVIEWS)||[]; const r=reviews.find(x=>x.id===id); if(!r) return; r.is_spam = !r.is_spam; if(r.is_spam) r.status='rejected'; save(KEY_REVIEWS,reviews); renderModeration(); updateOverview(); }

  function toggleReviewStatus(id, status){ if (USE_API) return apiUpdateReview(id, { status }).then(()=>{ renderModeration(); updateOverview(); }).catch(err=>alert('Failed: '+err.message)); const reviews = load(KEY_REVIEWS)||[]; const r = reviews.find(x=>x.id===id); if(!r) return; r.status = status; save(KEY_REVIEWS, reviews); renderModeration(); updateOverview(); }

  // Product detail page logic
  async function renderProductDetail(){
    const el = document.getElementById('product-detail');
    if (!el) return;
    const params = new URLSearchParams(location.search);
    const id = params.get('id');
    const products = load(KEY_PRODUCTS) || [];
    const p = products.find(x=>x.id===id);
    if (!p) { el.innerHTML = '<div class="alert alert-danger">Product not found</div>'; return; }
    const reviews = (load(KEY_REVIEWS)||[]).filter(r=>r.product_id===p.id && !r.is_deleted);
    const avg = (reviews.filter(r=>r.status==='approved' && !r.is_spam).reduce((s,r)=>s+r.rating,0) || 0) / (reviews.filter(r=>r.status==='approved' && !r.is_spam).length || 1);
    el.innerHTML = `
      <div class="card mb-3"><div class="card-body">
        <h2>${escapeHtml(p.name)}</h2>
        <div class="small mb-2">Avg rating: <strong>${(isFinite(avg)?avg:0).toFixed(2)}</strong> • ${reviews.length} reviews</div>
        <p>${escapeHtml(p.description||'')}</p>
      </div></div>
      <div class="card mb-3"><div class="card-body">
        <h5>Leave a review</h5>
        <form id="review-form">
          <div class="mb-2"><input name="user_name" class="form-control" placeholder="Your name" required></div>
          <div class="mb-2"><input name="rating" type="number" min="1" max="5" class="form-control" placeholder="Rating (1-5)" required></div>
          <div class="mb-2"><textarea name="review_text" class="form-control" placeholder="Your review" rows="3" required></textarea></div>
          <div><button class="btn btn-primary">Submit Review</button></div>
        </form>
      </div></div>
      <div class="card"><div class="card-body"><h5>Reviews</h5><div id="reviews-list">${reviews.map(r=>('<div class="review-card">'+escapeHtml(r.user_name)+' — '+r.rating+' ★<div class="small">'+escapeHtml(r.review_text)+'</div></div>')).join('') || '<div class="empty-state">No reviews yet</div>'}</div></div></div>
    `;

    const reviewForm = document.getElementById('review-form');
    if (reviewForm){
      reviewForm.addEventListener('submit', function(ev){
        ev.preventDefault();
        const fd = new FormData(reviewForm);
        const obj = { product_id: p.id, user_name: (fd.get('user_name')||'').trim(), rating: parseFloat(fd.get('rating'))||0, review_text: (fd.get('review_text')||'').trim(), status: 'pending', is_spam: false };
        if (USE_API){
          (async ()=>{
            try {
              await apiCreateReview(obj);
              await syncFromServer();
              renderProductDetail(); updateOverview(); alert('Review submitted (pending moderation)');
            } catch (err){ alert('API error: '+(err.message||err)); }
          })();
        } else {
          const reviews = load(KEY_REVIEWS) || [];
          const local = Object.assign({ id: uid('r'), is_deleted:false, created_at: new Date().toISOString() }, obj);
          reviews.push(local);
          save(KEY_REVIEWS, reviews);
          renderProductDetail(); updateOverview(); alert('Review submitted (pending moderation)');
        }
      });
    }
  }

  // Settings page
  function attachSettings(){
    const btn = document.getElementById('clear-data');
    if (!btn) return;
    btn.addEventListener('click', function(){ if(!confirm('Clear local data?')) return; localStorage.removeItem(KEY_PRODUCTS); localStorage.removeItem(KEY_REVIEWS); save(KEY_PRODUCTS, []); save(KEY_REVIEWS,[]); alert('Local data cleared'); location.href='index.html'; });
    // export/import
    const exportBtn = document.getElementById('export-data');
    const importInput = document.getElementById('import-file');
    if (exportBtn) exportBtn.addEventListener('click', function(){
      const data = { products: load(KEY_PRODUCTS)||[], reviews: load(KEY_REVIEWS)||[], exported_at: new Date().toISOString() };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'prm-data-'+(new Date().toISOString().slice(0,19).replace(/[:T]/g,'-'))+'.json';
      document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    });
    if (importInput) importInput.addEventListener('change', function(e){
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = function(evt){
        try {
          const parsed = JSON.parse(evt.target.result);
          if (!confirm('Importing will replace current local data. Continue?')) return;
          if (Array.isArray(parsed.products) && Array.isArray(parsed.reviews)){
            save(KEY_PRODUCTS, parsed.products);
            save(KEY_REVIEWS, parsed.reviews);
            alert('Import complete');
            location.href = 'index.html';
          } else {
            alert('Invalid file format.');
          }
        } catch (err){ alert('Failed to parse file: '+err.message); }
      };
      reader.readAsText(f);
    });
  }

  // Simple routing for pages on load
  let currentFilter = 'all';
  document.addEventListener('DOMContentLoaded', function(){
    // detect API and optionally sync
    (async ()=>{
      USE_API = await detectApi();
      if (USE_API) {
        console.info('API detected — syncing data from server');
        await syncFromServer();
      }
    })();

    // attach filters
    const filterAll = document.getElementById('filter-all');
    const filterActive = document.getElementById('filter-active');
    const filterHidden = document.getElementById('filter-hidden');
    if (filterAll) filterAll.addEventListener('click', ()=>{ currentFilter='all'; renderProducts(currentFilter); });
    if (filterActive) filterActive.addEventListener('click', ()=>{ currentFilter='active'; renderProducts(currentFilter); });
    if (filterHidden) filterHidden.addEventListener('click', ()=>{ currentFilter='hidden'; renderProducts(currentFilter); });

    renderProducts(currentFilter); updateOverview(); renderModeration(); renderProductDetail(); attachSettings();
  });

})();
