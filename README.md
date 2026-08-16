# Todo API (Express + Sequelize + PostgreSQL)

Struktur MVC simple, auth pake session (bukan JWT), buat login & CRUD todo.

## Struktur folder
```
todo-api/
├── app.js                  # entry point
├── config/
│   └── database.js         # koneksi sequelize
├── models/
│   ├── user.model.js
│   ├── todo.model.js
│   └── index.js
├── controllers/
│   ├── auth.controller.js
│   └── todo.controller.js
├── middlewares/
│   └── auth.middleware.js  # cek session login
├── routes/
│   ├── auth.routes.js
│   └── todo.routes.js
├── seeders/
│   └── seed.js              # data dummy user & todo
└── utils/
    └── response.js         # format response konsisten
```

## Cara install & jalanin

1. Bikin database postgres dulu:
```sql
CREATE DATABASE todo_db;
```

2. Copy `.env.example` jadi `.env`, terus sesuaikan kredensial DB kamu.

3. Install dependency:
```bash
npm install
```

4. Jalankan server:
```bash
npm run dev
```
Tabel `users` dan `todos` bakal otomatis kebuat pas server pertama kali nyala (lewat `sequelize.sync()`).

## Seeder (data dummy)

Buat isi database dengan data awal (2 user + beberapa todo), tinggal jalanin:
```bash
npm run seed
```
Ini bakal bikin (atau skip kalo udah ada, aman dijalanin berkali-kali):
- User `rizki` & `budi`, password sama-sama `password123`
- Beberapa todo dummy punya masing-masing user

Setelah itu langsung bisa login pake salah satu user di atas buat testing endpoint todo.

## Endpoint

### Auth
| Method | Endpoint            | Body                          | Keterangan          |
|--------|----------------------|--------------------------------|----------------------|
| POST   | /api/auth/register   | `{ username, password }`      | Daftar user baru     |
| POST   | /api/auth/login      | `{ username, password }`      | Login, bikin session |
| POST   | /api/auth/logout     | -                              | Logout               |
| GET    | /api/auth/me         | -                               | Data user yang login (wajib login) |

### Todo (wajib login / punya session valid)
| Method | Endpoint         | Body                                                          | Keterangan            |
|--------|-------------------|-----------------------------------------------------------------|-------------------------|
| GET    | /api/todos        | -  (query opsional: `search`, `status`, `priority`, `category`) | List todo milik user, bisa difilter |
| GET    | /api/todos/:id    | -                                                                | Detail satu todo       |
| POST   | /api/todos        | `{ title, description?, priority?, category?, due_date? }`      | Tambah todo baru       |
| PUT    | /api/todos/:id    | `{ title?, description?, is_done?, priority?, category?, due_date? }` | Update todo       |
| DELETE | /api/todos/:id    | -                                                                | Hapus todo             |

**Field pada Todo:**
| Field | Tipe | Keterangan |
|---|---|---|
| `title` | string, wajib | Judul todo |
| `description` | text, opsional | Catatan/detail tambahan |
| `is_done` | boolean | Status selesai, default `false` |
| `priority` | enum: `low` \| `medium` \| `high` | Default `medium` |
| `category` | string | Default `umum` |
| `due_date` | date (`YYYY-MM-DD`) | Opsional, tenggat waktu |

**Contoh filter:**
```
GET /api/todos?search=belajar&status=pending&priority=high&category=kuliah
```

## Front-end (View)

Tersedia halaman CRUD sederhana di `public/index.html` (HTML + Tailwind CDN + vanilla JS),
bisa diakses langsung di `http://localhost:3000/` setelah server jalan. Halaman ini
mengonsumsi endpoint API di atas menggunakan `fetch()` dengan session cookie.


## Format response
Semua response pake format seragam:
```json
{
  "code": 200,
  "success": true,
  "message": "...",
  "data": { }
}
```

## Catatan
- Auth pake `express-session`, session id disimpan di cookie `connect.sid`. Kalo test pake Postman/Insomnia, pastiin cookie di-enable biar session kebawa antar-request.
- Kalo mau deploy production, ganti session store default (in-memory) ke store yang persist, misal `connect-pg-simple` biar session gak ilang tiap restart server.
