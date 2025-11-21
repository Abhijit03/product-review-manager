// Utility functions for Product Review Manager

// API base selection logic:
// 1. If a global `window.API_BASE` is set by the host page, use that.
// 2. If `?api_base=` query param is present, use that.
// 3. If opened via file://, fall back to `http://localhost:3001/api` (common dev case).
// 4. Otherwise use same-origin `location.origin + '/api'` so serving frontend from backend works.
const _urlParams = typeof URLSearchParams !== 'undefined' ? new URLSearchParams(location.search) : null;
const _apiFromQuery = _urlParams ? (_urlParams.get('api_base') || _urlParams.get('api')) : null;
const API_BASE = (typeof window !== 'undefined' && window.API_BASE)
    || _apiFromQuery
    || (location.protocol === 'file:' ? 'http://localhost:3001/api' : `${location.origin}/api`);
console.info('[PRM] API_BASE =', API_BASE);

// Allow runtime override from other scripts: `window.setApiBase('http://localhost:3001/api')`.
if (typeof window !== 'undefined') {
    window.setApiBase = (base) => {
        console.info('[PRM] setApiBase ->', base);
        try { window.API_BASE = base; } catch (e) { /* ignore */ }
    };
}

async function handleResponse(res) {
  const text = await res.text();
  const contentType = res.headers.get('content-type') || '';
  let body = text;
  try { if (contentType.includes('application/json') && text) body = JSON.parse(text); } catch(e){ /* ignore */ }
  if (!res.ok) {
    console.error('[PRM] API ERROR', res.status, res.statusText, body);
    throw new Error(`${res.status} ${res.statusText} - ${body && body.error ? body.error : JSON.stringify(body)}`);
  }
  return body;
}

async function apiGet(path) {
  const res = await fetch(API_BASE + path, { credentials: 'same-origin' });
  return handleResponse(res);
}
async function apiPost(path, data) {
  const res = await fetch(API_BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    credentials: 'same-origin'
  });
  return handleResponse(res);
}
async function apiPut(path, data) {
  const res = await fetch(API_BASE + path, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    credentials: 'same-origin'
  });
  return handleResponse(res);
}
async function apiDelete(path) {
  const res = await fetch(API_BASE + path, {
    method: 'DELETE',
    credentials: 'same-origin'
  });
  return handleResponse(res);
}

// Local storage keys
const STORAGE_KEYS = {
    PRODUCTS: 'products',
    REVIEWS: 'reviews',
    PENDING_REVIEWS: 'pending_reviews'
};

// Initialize data if not exists
function initializeData() {
    if (!localStorage.getItem(STORAGE_KEYS.PRODUCTS)) {
        const initialProducts = [
            {
                id: 1,
                name: "Premium Wireless Headphones",
                price: 199.99,
                description: "Experience premium sound quality with our noise-cancelling wireless headphones. Featuring 30-hour battery life and crystal-clear call quality.",
                image: "headphones.jpg",
                rating: 4.8,
                reviewCount: 124
            },
            {
                id: 2,
                name: "Smart Fitness Watch",
                price: 149.99,
                description: "Track your fitness goals with our advanced smartwatch. Heart rate monitoring, GPS, and 7-day battery life.",
                image: "smartwatch.jpg",
                rating: 4.5,
                reviewCount: 89
            },
            {
                id: 3,
                name: "Ergonomic Office Chair",
                price: 299.99,
                description: "Stay comfortable during long work hours with our ergonomic office chair. Lumbar support and adjustable height.",
                image: "office-chair.jpg",
                rating: 4.7,
                reviewCount: 67
            }
        ];
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(initialProducts));
    }

    if (!localStorage.getItem(STORAGE_KEYS.REVIEWS)) {
        const initialReviews = {
            1: [
                {
                    id: 1,
                    productId: 1,
                    userName: "Sarah Johnson",
                    rating: 5,
                    reviewText: "Absolutely love these headphones! The sound quality is exceptional and the battery life lasts me all week. Highly recommend!",
                    date: "2023-03-15",
                    status: "approved"
                },
                {
                    id: 2,
                    productId: 1,
                    userName: "Michael Chen",
                    rating: 4,
                    reviewText: "Great headphones overall. The noise cancellation works well, though I wish they were a bit more comfortable for long sessions.",
                    date: "2023-02-28",
                    status: "approved"
                }
            ],
            2: [
                {
                    id: 3,
                    productId: 2,
                    userName: "Emma Rodriguez",
                    rating: 5,
                    reviewText: "Best fitness watch I've owned. Accurate tracking and the battery life is impressive!",
                    date: "2023-04-10",
                    status: "approved"
                }
            ]
        };
        localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(initialReviews));
    }

    if (!localStorage.getItem(STORAGE_KEYS.PENDING_REVIEWS)) {
        localStorage.setItem(STORAGE_KEYS.PENDING_REVIEWS, JSON.stringify([]));
    }
}

// Get products from localStorage
function getProducts() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS) || '[]');
}

// Get product by ID
function getProductById(id) {
    const products = getProducts();
    return products.find(product => product.id === parseInt(id));
}

// Get reviews for a product
function getReviews(productId) {
    const reviews = JSON.parse(localStorage.getItem(STORAGE_KEYS.REVIEWS) || '{}');
    return reviews[productId] || [];
}

// Get all pending reviews
function getPendingReviews() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.PENDING_REVIEWS) || '[]');
}

// Add a new review (goes to pending first)
function addReview(productId, reviewData) {
    const pendingReviews = getPendingReviews();
    const newReview = {
        id: Date.now(),
        productId: parseInt(productId),
        ...reviewData,
        date: new Date().toISOString().split('T')[0],
        status: 'pending'
    };
    
    pendingReviews.push(newReview);
    localStorage.setItem(STORAGE_KEYS.PENDING_REVIEWS, JSON.stringify(pendingReviews));
    return newReview;
}

// Approve a pending review
function approveReview(reviewId) {
    const pendingReviews = getPendingReviews();
    const reviewIndex = pendingReviews.findIndex(review => review.id === reviewId);
    
    if (reviewIndex === -1) return null;
    
    const approvedReview = pendingReviews[reviewIndex];
    approvedReview.status = 'approved';
    
    // Remove from pending
    pendingReviews.splice(reviewIndex, 1);
    localStorage.setItem(STORAGE_KEYS.PENDING_REVIEWS, JSON.stringify(pendingReviews));
    
    // Add to approved reviews
    const allReviews = JSON.parse(localStorage.getItem(STORAGE_KEYS.REVIEWS) || '{}');
    if (!allReviews[approvedReview.productId]) {
        allReviews[approvedReview.productId] = [];
    }
    allReviews[approvedReview.productId].push(approvedReview);
    localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(allReviews));
    
    return approvedReview;
}

// Reject a pending review
function rejectReview(reviewId) {
    const pendingReviews = getPendingReviews();
    const reviewIndex = pendingReviews.findIndex(review => review.id === reviewId);
    
    if (reviewIndex === -1) return null;
    
    const rejectedReview = pendingReviews[reviewIndex];
    rejectedReview.status = 'rejected';
    
    // Remove from pending (or you could move to rejected storage)
    pendingReviews.splice(reviewIndex, 1);
    localStorage.setItem(STORAGE_KEYS.PENDING_REVIEWS, JSON.stringify(pendingReviews));
    
    return rejectedReview;
}

// Create a new product
function createProduct(productData) {
    const products = getProducts();
    const newProduct = {
        id: Date.now(),
        ...productData,
        rating: 0,
        reviewCount: 0,
        image: 'default-product.jpg'
    };
    
    products.push(newProduct);
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
    return newProduct;
}

// Format date for display
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

// Generate star rating HTML
function generateStarRating(rating) {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    
    let stars = '';
    for (let i = 0; i < 5; i++) {
        if (i < fullStars) {
            stars += '★';
        } else if (i === fullStars && hasHalfStar) {
            stars += '½';
        } else {
            stars += '☆';
        }
    }
    
    return `<span class="stars">${stars}</span>`;
}

// Show alert message
function showAlert(message, type = 'success') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;
    
    document.body.prepend(alertDiv);
    
    setTimeout(() => {
        alertDiv.remove();
    }, 5000);
}

// Note: do not auto-initialize localStorage here so the app uses the backend API by default.
// If you want local fallback for offline testing, call `initializeData()` manually from a debug page.