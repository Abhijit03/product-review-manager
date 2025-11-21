const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');

const productRoutes = require('./routes/productRoutes');
const reviewRoutes = require('./routes/reviewRoutes');

const app = express();
const PORT = process.env.PORT || 4000;

// ---------------------- Logging Middleware ----------------------
app.use((req, res, next) => {
  console.log(new Date().toISOString(), req.method, req.originalUrl);
  next();
});

// ---------------------- CORS ----------------------
app.use(cors({
  origin: true,
  methods: ['GET','POST','PUT','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization','Accept'],
  credentials: true
}));

app.options('*', cors());

// ---------------------- Body Parser ----------------------
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// ---------------------- API ROUTES ----------------------
app.use('/api/products', productRoutes);
app.use('/api/reviews', reviewRoutes);

// Test API root
app.get('/api', (req, res) => {
  res.json({ message: 'Product Review Manager API is running' });
});

// ---------------------- FRONTEND ----------------------
const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');
app.use(express.static(FRONTEND_DIR));

// Serve main pages
app.get(['/', '/index.html', '/product.html', '/admin.html'], (req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, 'index.html'));
});

// ---------------------- FIXED CATCH-ALL (DO NOT TOUCH APIs) ----------------------
app.get(/^\/(?!api).*/, (req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, 'index.html'));
});

// ---------------------- ERROR HANDLER ----------------------
app.use((err, req, res, next) => {
  console.error(err.stack || err);
  res.status(err.status || 500).json({ error: err.message || 'Server Error' });
});

// ---------------------- START SERVER ----------------------
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
