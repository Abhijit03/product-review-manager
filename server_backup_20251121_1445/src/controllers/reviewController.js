const Review = require('../models/reviewModel');

exports.createReview = async (req, res) => {
    try {
        const id = await Review.create(req.body);
        const created = await Review.findById(id);
        res.status(201).json({ success: true, data: created });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message || error });
    }
};

exports.getAllReviews = async (req, res) => {
    try {
        const { productId, status } = req.query;
        let reviews;
        if (productId || status) {
            reviews = await Review.findAll({ productId, status });
        } else if (typeof Review.findAll === 'function') {
            reviews = await Review.findAll();
        } else {
            reviews = [];
        }
        res.status(200).json({ success: true, data: reviews });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message || error });
    }
};

exports.getReviewById = async (req, res) => {
    try {
        const review = await Review.findById(req.params.id);
        if (!review) return res.status(404).json({ success: false, message: 'Review not found' });
        res.status(200).json({ success: true, data: review });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message || error });
    }
};

exports.updateReview = async (req, res) => {
    try {
        await Review.update(req.params.id, req.body);
        const updated = await Review.findById(req.params.id);
        res.status(200).json({ success: true, data: updated });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message || error });
    }
};

exports.deleteReview = async (req, res) => {
    try {
        await Review.delete(req.params.id);
        res.status(204).json({ success: true, data: null });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message || error });
    }
};
