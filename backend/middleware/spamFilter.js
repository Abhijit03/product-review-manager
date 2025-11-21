// Simple spam detection middleware. Attaches req.spamResult = true if spam detected.
const badWords = ['idiot', 'stupid', 'nonsense', 'dumb', 'trash', 'hate'];

function hasBadWord(text) {
  const lower = text.toLowerCase();
  return badWords.some(w => lower.includes(w));
}

function hasShortText(text) {
  return text.trim().length < 10;
}

function hasRepeatedWords(text) {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return false;
  const counts = {};
  for (const w of words) {
    counts[w] = (counts[w] || 0) + 1;
    if (counts[w] >= 6) return true; // repeated 6+ times
  }
  return false;
}

module.exports = (req, res, next) => {
  const text = String(req.body.review_text || '');
  const reasons = [];
  if (hasBadWord(text)) reasons.push('bad_word');
  if (hasShortText(text)) reasons.push('short_text');
  if (hasRepeatedWords(text)) reasons.push('repeated_words');

  if (reasons.length) {
    // mark spam and set status to rejected via controllers
    req.spamResult = true;
    req.spamReasons = reasons;
  } else {
    req.spamResult = false;
  }
  next();
};