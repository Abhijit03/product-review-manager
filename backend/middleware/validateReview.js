module.exports = (req, res, next) => {
  const { user_name, rating, review_text } = req.body;
  if (!user_name || typeof user_name !== 'string' || user_name.trim().length < 1) {
    return res.status(400).json({ error: 'user_name is required' });
  }
  const r = Number(rating);
  if (!r || r < 1 || r > 5) {
    return res.status(400).json({ error: 'rating must be a number between 1 and 5' });
  }
  if (!review_text || typeof review_text !== 'string') {
    return res.status(400).json({ error: 'review_text is required' });
  }
  next();
};