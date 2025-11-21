const mysql = require('mysql2');
const config = require('../config/config');

// config exports an object with a `db` property
const dbConfig = config.db || {};

const pool = mysql.createPool({
    host: dbConfig.host || 'localhost',
    user: dbConfig.user || 'root',
    password: dbConfig.password || '',
    database: dbConfig.database || 'product_review_manager',
    port: dbConfig.port || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
});

pool.getConnection((err, connection) => {
    if (err) {
        console.error('Error connecting to the database:', err);
        return;
    }
    console.log('Connected to the database as ID ' + connection.threadId);
    connection.release();
});

module.exports = pool.promise();
