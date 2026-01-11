const express = require('express');
const Database = require('better-sqlite3');
const cookieParser = require('cookie-parser');
const app = express();
const db = new Database('database.db');

// Setup Database
db.exec("CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT, email TEXT, role TEXT, api_key TEXT)");

app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static('public'));

// 1. Halaman Utama - Katalog ECU
app.get('/', (req, res) => {
    const ecus = [
        { id: 1, name: 'Bosch EDC17', img: '/images/ecu1.jpg' },
        { id: 2, name: 'Magneti Marelli', img: '/images/ecu2.jpg' },
        { id: 3, name: 'Denso Generation 1', img: '/images/ecu3.jpg' }
    ];
    res.render('index', { ecus });
});

// 2. Halaman Register
app.get('/register', (req, res) => res.render('register'));

app.post('/register', (req, res) => {
    const { username, email } = req.body;
    // Simpan user baru dengan role 'user'
    db.prepare("INSERT INTO users (username, email, role, api_key) VALUES (?, ?, 'user', 'PENDING')").run(username, email);
    res.send("Registrasi berhasil! Admin akan mengecek akunmu.");
});

// 3. Halaman Admin (Melihat siapa yang sudah daftar)
app.get('/admin', (req, res) => {
    const users = db.prepare("SELECT * FROM users").all();
    res.render('admin', { users });
});

app.listen(3000, () => console.log('Server jalan di http://localhost:3000'));