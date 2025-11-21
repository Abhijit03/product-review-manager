const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const spamFilter = require('../middleware/spamFilter');
const validateReview = require('../middleware/validateReview');

// Create review for product
router.post('/product/:productId', validateReview, spamFilter, reviewController.createReview);

// Update review
router.put('/:id', validateReview, spamFilter, reviewController.updateReview);

// Soft delete review
router.delete('/:id', reviewController.softDeleteReview);

// Moderation endpoints
router.get('/admin/pending', reviewController.listPendingReviews);
router.post('/:id/approve', reviewController.approveReview);
router.post('/:id/reject', reviewController.rejectReview);
router.post('/:id/spam', reviewController.markSpam);

module.exports = router;