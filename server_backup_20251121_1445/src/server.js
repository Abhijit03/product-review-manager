require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const db = require('./db/index');
const config = require('./config/config');
const app = express();
const path = require('path');
const PORT = process.env.PORT || config.server.port || 4000;

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Import routes
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const reviewRoutes = require('./routes/reviews');

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/reviews', reviewRoutes);

// Lightweight health endpoint for smoke tests
app.get('/api/ping', (req, res) => {
    res.json({ ok: true, time: new Date().toISOString(), env: process.env.NODE_ENV || 'development' });
});

// Serve frontend static files from the top-level `frontend` folder.
const frontendPath = path.join(__dirname, '..', '..', 'frontend');
app.use(express.static(frontendPath));

// SPA fallback: serve index.html for any non-API route (so client-side routing works)
app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(frontendPath, 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send('Something broke!');
});

// Start the server (verify DB connection first)
function startServer(port, attempts = 5) {
    const srv = app.listen(port, () => {
        console.log(`Server is running on http://localhost:${port}`);
    });
    srv.on('error', (err) => {
        if (err && err.code === 'EADDRINUSE' && attempts > 0) {
            console.warn(`Port ${port} in use, trying ${port + 1}...`);
            startServer(port + 1, attempts - 1);
        } else {
            console.error('Failed to start server:', err);
        }
    });
}

db.query('SELECT 1')
    .then(() => {
        startServer(PORT);
    })
    .catch(async (err) => {
        console.error('Database connection failed:', err && err.message ? err.message : err);
        // start server anyway
        startServer(PORT);
    });
