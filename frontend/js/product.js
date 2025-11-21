// Product page functionality

document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(location.search);
  const id = params.get('id');
  if (!id) {
    document.getElementById('product-details').innerText = 'Product id is required';
    return;
  }

  async function loadProduct() {
    try {
      const product = await apiGet(`/products/${id}`);
      renderProduct(product);
    } catch (err) {
      console.error('[loadProduct]', err);
      document.getElementById('product-details').innerHTML = `<div class="alert alert-error">Failed to load product: ${escapeHtml(err.message)}</div>`;
    }
  }

  const form = document.getElementById('review-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = {
      user_name: form.user_name.value.trim(),
      rating: Number(form.rating.value),
      review_text: form.review_text.value.trim(),
      product_id: id
    };
    if (!data.user_name || !data.rating || !data.review_text) {
      document.getElementById('review-feedback').innerText = 'Please complete the form';
      return;
    }
    try {
      const resp = await apiPost('/reviews', data);
      // resp is { success: true, data: createdReview }
      const created = resp && resp.data ? resp.data : resp;
      const status = created && (created.status || created.state) ? (created.status || created.state) : 'submitted';
      document.getElementById('review-feedback').innerText = `Review submitted — status: ${status}`;
      form.reset();
      await loadProduct();
    } catch (err) {
      console.error('[submit review]', err);
      document.getElementById('review-feedback').innerText = 'Failed to submit: ' + err.message;
    }
  });

  await loadProduct();
});

function renderProduct(product) {
  const el = document.getElementById('product-details');
  const reviewsHtml = (product.reviews || []).map(r => {
    return `<div class="review-card">
      <div class="review-header">
        <div><span class="reviewer-name">${escapeHtml(r.user_name)}</span> <span class="small">• ${r.rating} ★</span></div>
        <div><span class="review-status ${r.status ? ('status-' + r.status) : ''}">${escapeHtml(r.status)}</span></div>
      </div>
      <div class="review-text">${escapeHtml(r.review_text)}</div>
    </div>`;
  }).join('') || '<div class="empty-state"><h3>No reviews yet</h3></div>';

  el.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 320px;gap:1.5rem;align-items:start">
      <div>
        <h2>${escapeHtml(product.name)}</h2>
        <div class="small">Avg rating: ${Number(product.avg_rating || 0).toFixed(2)} (${product.review_count || 0} reviews)</div>
        <p class="product-description" style="margin-top:1rem;">${escapeHtml(product.description || '')}</p>
      </div>
      <aside class="card" style="padding:1rem;">
        <div class="price" style="font-size:1.5rem;font-weight:bold;">$${Number(product.price).toFixed(2)}</div>
        <div style="margin-top:1rem;display:flex;gap:0.5rem;flex-wrap:wrap;">
          <a class="btn" href="index.html">Back</a>
          <a class="btn btn-secondary" href="admin.html">Moderation</a>
        </div>
      </aside>
    </div>

    <hr style="margin:1.5rem 0;" />
    <section>
      <h3>Reviews</h3>
      <div id="reviews">${reviewsHtml}</div>
    </section>
  `;
}