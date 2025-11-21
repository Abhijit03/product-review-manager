module.exports = {
    db: {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '7020',
        database: process.env.DB_NAME || 'product_review_manager',
        port: process.env.DB_PORT || 3306,
    },
    server: {
        port: process.env.PORT || 3000,
    },
    jwtSecret: process.env.JWT_SECRET || 'your_jwt_secret',
};
