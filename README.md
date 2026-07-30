# Nexora Party — Arena Sistem Informasi

Versi baru: **backend Python Flask** + **frontend HTML/CSS/JS murni** (tanpa React/Vite,
tanpa build step) dengan tampilan modern (dark, glassmorphic, neon-accent), database
**TiDB** (MySQL-compatible) untuk produksi, dan siap deploy ke **Vercel**.

Konsep game **tetap dipertahankan** — 4 trial:
- **Flowforge** (numeric) — telusuri flowchart algoritma, temukan nilai Output.
- **Data Noir** (logic) — query database tersangka gaya SQL, deduksi pelaku.
- **Code Vault** (memory) — hafalkan source code, jawab soal recall & trace.
- **Nodecraft** (spatial) — baca topologi susunan kubus, jawab soal penalaran jaringan.

## Yang berubah dari versi sebelumnya
- Backend: **FastAPI → Flask** (pola MVC: `models/` + `routes/` sebagai blueprint).
- Frontend: **React/Vite → HTML/CSS/JS vanilla** (ES modules, tanpa build step) dengan
  desain ulang total (tema lama yang terkesan jadul diganti dark-glassmorphism modern).
- Auth: token statis → **session cookie Flask** — mendukung **logout sungguhan** per role
  (admin & player), session dihapus di server, bukan cuma dibuang di browser.
- Password admin sekarang punya **tombol lihat/sembunyikan (👁)** di form login.
- Database: **TiDB** (MySQL-compatible, serverless) untuk produksi; SQLite tetap tersedia
  sebagai fallback lokal supaya development tidak perlu setup apa pun.
- Deploy: **Vercel** — frontend statis + backend Flask sebagai serverless function Python.

## Struktur folder
```
NEXORA_PARTY/
├── backend/
│   ├── app/
│   │   ├── __init__.py      # app factory (wiring blueprint, session, CORS)
│   │   ├── config.py        # baca .env
│   │   ├── db.py            # koneksi TiDB/SQLite + init tabel
│   │   ├── auth.py          # session-based auth (login_required/admin_required)
│   │   ├── models/          # settings, game_meta, score, room
│   │   └── routes/          # blueprint per resource (auth, settings, scores, dst.)
│   ├── requirements.txt
│   ├── .env.example
│   └── run.py                # jalankan lokal: python run.py
├── frontend/
│   ├── index.html
│   ├── css/style.css         # design system modern (dark glassmorphic)
│   └── js/
│       ├── main.js           # router/orkestrator
│       ├── api.js            # pemanggil REST API (session cookie)
│       ├── store.js          # state aplikasi
│       ├── icons.js          # ikon SVG inline (tanpa dependency)
│       ├── screens/          # access(login), lobby, arena, summary, admin
│       ├── trials/           # 4 game: numeric, logic, memory, spatial
│       ├── shared/           # flowchart & topology SVG renderer, komponen bersama
│       └── game/             # generator soal & konstanta (port dari versi lama)
├── api/index.py               # entry point Vercel (WSGI Flask)
├── vercel.json
└── requirements.txt            # duplikat backend/requirements.txt (dibaca Vercel)
```

## Menjalankan secara lokal

### 1. Backend (Flask)
```bash
cd backend
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# .env default DB_ENGINE=sqlite — langsung jalan tanpa setup database apa pun
python run.py
```
Backend berjalan di `http://localhost:4000`, sekaligus menyajikan file frontend statis
di root (`/`), jadi cukup buka `http://localhost:4000` di browser untuk mencoba semuanya.

Kalau frontend ingin dijalankan terpisah (mis. `python -m http.server` di folder
`frontend/`), tambahkan `window.__NEXORA_API_URL__ = "http://localhost:4000/api"`
sebelum `<script src="js/main.js">` di `index.html`, dan set `CORS_ORIGINS` di `.env`.

### 2. Login default
- **Player**: ketik nama apa saja (≥ 2 karakter), tidak perlu password.
- **Admin**: username `admin`, password sesuai `ADMIN_PASSWORD` di `.env`
  (default `nexora-admin` — **wajib diganti** sebelum deploy).

## Menghubungkan ke TiDB (untuk produksi / Vercel)
1. Buat cluster gratis di [TiDB Cloud](https://tidbcloud.com) (Serverless tier).
2. Di dashboard cluster → **Connect**, salin host, port, username, password, dan buat
   database baru misalnya `nexora_party`.
3. Isi environment variable berikut (di `.env` lokal atau di Vercel → Settings →
   Environment Variables):
   ```
   DB_ENGINE=tidb
   TIDB_HOST=gateway01.xx-xxxxx.prod.aws.tidbcloud.com
   TIDB_PORT=4000
   TIDB_USER=xxxxxxxxxx.root
   TIDB_PASSWORD=********
   TIDB_DATABASE=nexora_party
   TIDB_SSL=true
   ```
4. Tabel dibuat otomatis saat aplikasi pertama kali start (`init_db()` di `app/db.py`).
   Tidak perlu migrasi manual.

## Deploy ke Vercel
1. Push folder `NEXORA_PARTY/` ini ke repo Git (GitHub/GitLab/Bitbucket).
2. Di Vercel: **New Project** → import repo tersebut.
3. Vercel otomatis mendeteksi `requirements.txt` di root → dibuild sebagai Python
   serverless function (`api/index.py`), dan folder `frontend/` disajikan sebagai
   static hosting (diatur lewat `outputDirectory` di `vercel.json`). **Tidak perlu
   build command** karena frontend murni HTML/CSS/JS.
4. Set Environment Variables di Vercel (Project → Settings → Environment Variables):
   ```
   ADMIN_USERNAME=admin
   ADMIN_PASSWORD=<password-kuat>
   SECRET_KEY=<random-string-panjang>
   DB_ENGINE=tidb
   TIDB_HOST=...
   TIDB_PORT=4000
   TIDB_USER=...
   TIDB_PASSWORD=...
   TIDB_DATABASE=nexora_party
   TIDB_SSL=true
   ```
5. Deploy. Semua route `/api/*` diarahkan ke Flask (`api/index.py`), sisanya disajikan
   sebagai file statis dari `frontend/`.

## Fitur yang ditambahkan sesuai permintaan
- ✅ Backend Flask (Python) menggantikan FastAPI.
- ✅ Frontend HTML/CSS/JS murni dengan tampilan modern (dark, glassmorphic, neon accent
  per trial), menggantikan tema lama yang terasa jadul — sambil tetap mempertahankan
  4 mekanisme game aslinya.
- ✅ Tombol lihat/sembunyikan password di form login admin.
- ✅ Tombol **Logout** di topbar, tersedia untuk kedua role (admin & player), dan
  benar-benar menghapus session di server (bukan cuma di localStorage).
- ✅ Database TiDB (dengan fallback SQLite untuk dev lokal).
- ✅ Konfigurasi siap deploy ke Vercel (`vercel.json` + `api/index.py`).
