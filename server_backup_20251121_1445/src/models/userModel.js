const mysql = require('mysql2');

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});

const User = {
    create: (userData, callback) => {
        const query = 'INSERT INTO users (username, email, password) VALUES (?, ?, ?)';
        pool.query(query, [userData.username, userData.email, userData.password], callback);
    },
    findById: (id, callback) => {
        const query = 'SELECT * FROM users WHERE id = ?';
        pool.query(query, [id], callback);
    },
    findByEmail: (email, callback) => {
        const query = 'SELECT * FROM users WHERE email = ?';
        pool.query(query, [email], callback);
    },
    update: (id, userData, callback) => {
        const query = 'UPDATE users SET username = ?, email = ? WHERE id = ?';
        pool.query(query, [userData.username, userData.email, id], callback);
    },
    delete: (id, callback) => {
        const query = 'DELETE FROM users WHERE id = ?';
        pool.query(query, [id], callback);
    },
};

module.exports = User;
