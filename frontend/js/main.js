// Main page functionality

document.addEventListener('DOMContentLoaded', () => {
  const listEl = document.getElementById('products');
  const form = document.getElementById('create-product-form');

  async function load() {
    try {
      const products = await apiGet('/products');
      listEl.innerHTML = '';
      if (!products.length) {
        listEl.innerHTML = '<div class="empty-state"><h3>No products yet</h3></div>';
        return;
      }
      products.forEach(p => {
        const el = document.createElement('div');
        el.className = 'product-card';
        el.innerHTML = `
          <div>
            <h3>${escapeHtml(p.name)}</h3>
            <div class="small">Avg rating: ${Number(p.avg_rating || 0).toFixed(2)} (${p.review_count || 0} reviews)</div>
            <p class="description">${escapeHtml(p.description || '')}</p>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px">
            <div class="price">$${Number(p.price).toFixed(2)}</div>
            <div class="actions">
              <a href="product.html?id=${p.id}" class="btn">View</a>
              <button class="btn btn-secondary" data-id="${p.id}" data-action="edit">Edit</button>
              <button class="btn btn-danger" data-id="${p.id}" data-action="delete">Delete</button>
            </div>
          </div>
        `;
        listEl.appendChild(el);
      });

      // attach delegated listeners for edit/delete
      listEl.querySelectorAll('[data-action]').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          const id = btn.getAttribute('data-id');
          const action = btn.getAttribute('data-action');
          if (action === 'delete') {
            if (!confirm('Delete product? This removes product and its reviews.')) return;
            try {
              await apiDelete(`/products/${id}`);
              await load();
            } catch (err) {
              console.error(err);
              alert('Delete failed: ' + err.message);
            }
          } else if (action === 'edit') {
            try {
              const product = await apiGet(`/products/${id}`);
              const newName = prompt('Product name', product.name);
              if (newName === null) return; // cancelled
              const newPrice = prompt('Price', product.price);
              if (newPrice === null) return;
              const newDesc = prompt('Description', product.description || '');
              if (newDesc === null) return;
              await apiPut(`/products/${id}`, { name: newName, price: parseFloat(newPrice) || 0, description: newDesc });
              await load();
            } catch (err) {
              console.error(err);
              alert('Update failed: ' + err.message);
            }
          }
        });
      });

    } catch (err) {
      console.error('[load products] error', err);
      listEl.innerHTML = `<div class="alert alert-error">Failed to load products: ${escapeHtml(err.message)}</div>`;
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = {
      name: form.name.value.trim(),
      price: parseFloat(form.price.value) || 0,
      description: form.description.value.trim()
    };
    if (!data.name) {
      alert('Name is required');
      return;
    }
    try {
      await apiPost('/products', data);
      form.reset();
      await load();
    } catch (err) {
      console.error('[create-product] error', err);
      alert('Failed to create product: ' + err.message);
    }
  });

  // initial load
  load();
});

// simple escaping
function escapeHtml(s){ return String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"})[c]); }