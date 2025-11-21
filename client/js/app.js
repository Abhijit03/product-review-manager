// client/js/app.js

document.addEventListener('DOMContentLoaded', () => {
    const productForm = document.getElementById('product-form');
    const reviewForm = document.getElementById('review-form');
    const productList = document.getElementById('product-list');
    const reviewList = document.getElementById('review-list');

    productForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(productForm);
        const productData = Object.fromEntries(formData.entries());

        await api.createProduct(productData);
        loadProducts();
        productForm.reset();
    });

    reviewForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(reviewForm);
        const reviewData = Object.fromEntries(formData.entries());

        await api.createReview(reviewData);
        loadReviews(reviewData.productId);
        reviewForm.reset();
    });

    async function loadProducts() {
        const products = await api.getProducts();
        productList.innerHTML = products.map(product => `
            <li>
                ${product.name} - ${product.description}
                <button onclick="loadReviews(${product.id})">View Reviews</button>
            </li>
        `).join('');
    }

    async function loadReviews(productId) {
        const reviews = await api.getReviews(productId);
        reviewList.innerHTML = reviews.map(review => `
            <li>
                ${review.content} - ${review.rating} stars
            </li>
        `).join('');
    }

    loadProducts();
});