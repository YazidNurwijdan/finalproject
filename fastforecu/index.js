const express = require('express');
const mysql = require('mysql2');
const cookieParser = require('cookie-parser');
const crypto = require('crypto');
const app = express();

// 1. KONEKSI MYSQL
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',      // Sesuaikan dengan user MySQL Workbench kamu
    password: '',      // Sesuaikan dengan password MySQL kamu
    database: 'fastforecu'
});

db.connect((err) => {
    if (err) {
        console.error('Koneksi MySQL Gagal: ' + err.stack);
        return;
    }
    console.log('Terhubung ke MySQL FastForEcu');
});

// 2. MIDDLEWARE
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static('public'));

// 3. FUNGSI GENERATE API KEY
function generateRandomKey() {
    return crypto.randomBytes(16).toString('hex').toUpperCase();
}

// ---------------------------------------------------------
// 4. ROUTES - HALAMAN WEB (UI)
// ---------------------------------------------------------

// Halaman Utama: Katalog ECU
app.get('/', (req, res) => {
    const sql = "SELECT * FROM products";
    db.query(sql, (err, results) => {
        if (err) return res.status(500).send("Database Error");
        res.render('index', { ecus: results });
    });
});

// Halaman Register
app.get('/register', (req, res) => {
    res.render('register');
});

app.post('/register', (req, res) => {
    const { username, email } = req.body;
    const sql = "INSERT INTO users (username, email) VALUES (?, ?)";
    db.query(sql, [username, email], (err, result) => {
        if (err) return res.status(500).send("Gagal Registrasi");
        res.send("Registrasi Berhasil! Data sudah masuk ke Admin. Silahkan tunggu aktivasi.");
    });
});

// Halaman Admin: Cek User & Generate API Key
app.get('/admin', (req, res) => {
    const sql = "SELECT * FROM users";
    db.query(sql, (err, results) => {
        if (err) return res.status(500).send("Error ambil data");
        res.render('admin', { users: results });
    });
});

// Action Admin: Kasih API Key ke User
app.post('/admin/generate-key/:id', (req, res) => {
    const userId = req.params.id;
    const newKey = "FAST-" + generateRandomKey();
    const sql = "UPDATE users SET api_key = ? WHERE id = ?";
    db.query(sql, [newKey, userId], (err, result) => {
        if (err) return res.status(500).send("Gagal update key");
        res.redirect('/admin');
    });
});

// ---------------------------------------------------------
// 5. ROUTES - API ENDPOINT (DATA YANG DIJUAL)
// ---------------------------------------------------------

app.get('/api/v1/ecu-data/:id', (req, res) => {
    const userKey = req.headers['x-api-key']; 

    if (!userKey) {
        return res.status(401).json({ message: "Akses ditolak. API Key tidak ditemukan." });
    }

    // Cek validitas API Key di MySQL
    const sqlUser = "SELECT * FROM users WHERE api_key = ?";
    db.query(sqlUser, [userKey], (err, results) => {
        if (err || results.length === 0 || results[0].api_key === 'PENDING') {
            return res.status(403).json({ message: "API Key tidak valid atau belum aktif." });
        }

        // Jika OK, berikan data ECU dari tabel products
        const ecuId = req.params.id;
        db.query("SELECT * FROM products WHERE id = ?", [ecuId], (err, product) => {
            if (err || product.length === 0) return res.status(404).json({ message: "Data tidak ditemukan." });
            
            res.json({
                message: "Akses Berhasil!",
                authorized_user: results[0].username,
                ecu_details: product[0]
            });
        });
    });
});

// 6. JALANKAN SERVER
app.listen(3000, () => {
    console.log('Server FastForEcu jalan di http://localhost:3000');
});