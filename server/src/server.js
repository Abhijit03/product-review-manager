require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const pool = require('./db/index');
const config = require('./config/config');

const app = express();
const PORT = Number(process.env.PORT || config.server?.port || 4000);

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Mount optional routes if they exist
try {
    const authRoutes = require('./routes/auth');
    app.use('/api/auth', authRoutes);
} catch (e) {
    // ignore if not present
}
try {
    const productRoutes = require('./routes/products');
    const reviewRoutes = require('./routes/reviews');
    app.use('/api/products', productRoutes);
    app.use('/api/reviews', reviewRoutes);
} catch (e) {
    console.warn('Product/review routes not yet available:', e.message);
}

app.get('/api/ping', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));

// Serve frontend
const frontendPath = path.join(__dirname, '..', '..', 'frontend');
app.use(express.static(frontendPath));
app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(frontendPath, 'index.html'));
});

// Start: ensure DB connection and (optionally) run migrations, then start server
async function start() {
    try {
        const conn = await pool.getConnection();
        await conn.query('SELECT 1');
        conn.release();

        // Optionally run migrations (script available at src/scripts/migrate.js)
        try {
            // require the script so it's easy to run programmatically if desired
            // but do not force execution here to avoid unexpected long startup times
            // const migrate = require('./scripts/migrate');
        } catch (mErr) {
            // ignore
        }

        app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
    } catch (err) {
        console.error('DB connection failed:', err.message || err);
        if (process.env.START_WITHOUT_DB === 'true') {
            console.warn('START_WITHOUT_DB=true — starting server without DB connection (development only)');
            app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
            return;
        }
        process.exit(1);
    }
}

start();