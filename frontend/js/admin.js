// Admin page functionality

document.addEventListener('DOMContentLoaded', function() {
    const pendingReviewsContainer = document.getElementById('pending-reviews');

    async function loadPendingReviews() {
        pendingReviewsContainer.innerHTML = '';
        try {
            const resp = await apiGet('/reviews?status=pending');
            const pendingReviews = resp.data || [];
            if (pendingReviews.length === 0) {
                pendingReviewsContainer.innerHTML = `
                    <div class="empty-state">
                        <h3>No Pending Reviews</h3>
                        <p>All reviews have been moderated.</p>
                    </div>
                `;
                return;
            }

            for (const review of pendingReviews) {
                let productName = 'Unknown Product';
                try {
                    const p = await apiGet(`/products/${review.product_id || review.productId}`);
                    productName = p.name || p.data && p.data.name || productName;
                } catch (e) {
                    // ignore
                }

                const reviewElement = document.createElement('div');
                reviewElement.className = 'card';
                reviewElement.innerHTML = `
                    <div class="review-header">
                        <div class="d-flex align-center gap-1 flex-wrap">
                            <span class="review-author">${escapeHtml(review.user_name || review.userName || 'Anonymous')}</span>
                            <span class="badge badge-pending">Pending</span>
                        </div>
                        <div class="d-flex align-center gap-1">
                            ${generateStarRating(review.rating || 0)}
                            <span class="review-date">${formatDate(review.created_at || review.date || '')}</span>
                        </div>
                    </div>
                    <div class="review-content">
                        <p><strong>Product:</strong> ${escapeHtml(productName)}</p>
                        <p>${escapeHtml(review.review_text || review.reviewText || '')}</p>
                    </div>
                    <div class="review-actions">
                        <button class="btn btn-success approve-btn" data-id="${review.id}">Approve</button>
                        <button class="btn btn-danger reject-btn" data-id="${review.id}">Reject</button>
                    </div>
                `;
                pendingReviewsContainer.appendChild(reviewElement);
            }

            // attach delegated listeners
            pendingReviewsContainer.querySelectorAll('.approve-btn').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    const id = btn.getAttribute('data-id');
                    if (!confirm('Approve this review?')) return;
                    try {
                        await apiPut(`/reviews/${id}`, { status: 'approved' });
                        showAlert('Review approved', 'success');
                        await loadPendingReviews();
                    } catch (err) {
                        console.error(err);
                        alert('Failed to approve: ' + err.message);
                    }
                });
            });

            pendingReviewsContainer.querySelectorAll('.reject-btn').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    const id = btn.getAttribute('data-id');
                    if (!confirm('Reject this review?')) return;
                    try {
                        await apiPut(`/reviews/${id}`, { status: 'rejected' });
                        showAlert('Review rejected', 'warning');
                        await loadPendingReviews();
                    } catch (err) {
                        console.error(err);
                        alert('Failed to reject: ' + err.message);
                    }
                });
            });

        } catch (err) {
            console.error('Failed to load pending reviews', err);
            pendingReviewsContainer.innerHTML = `<div class="alert alert-error">Failed to load pending reviews: ${escapeHtml(err.message || err)}</div>`;
        }
    }

    // Initial load
    loadPendingReviews();
});