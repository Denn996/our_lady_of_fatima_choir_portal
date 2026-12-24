# St. Augustine Chaplaincy Catholic Church — Our Lady of Fatima Choir Portal

A full-stack choir management and media portal for **St. Augustine Chaplaincy Catholic Church** (Taita Taveta University — Our Lady of Fatima Choir), built with **React (Vite + Tailwind CSS)**, **Python Django + Django REST Framework (SimpleJWT)**, and **Neon PostgreSQL**.

## Features Included

- **Music Recordings (Audio)**: Upload, categorize (Entrance, Offertory, Communion, Marian, etc.), stream previews, and allow approved logged-in members to download.
- **Shooted Music Videos**: Upload video files directly (`.mp4`, `.webm`, `.mov`) **or** attach YouTube/Vimeo links, with thumbnail preview and authenticated downloads.
- **Music Notes & Sheet Music (Teachers & Training)**: Dedicated upload permission for `teacher` (trainer) and `admin` roles with notation type (Staff, Tonic Sol-fa, Lyrics & Chords, Training Guide), voice part, key, tempo, and teaching notes.
- **Choir Images Gallery**: Album-organized photo gallery with lightbox viewer and authenticated member downloads.
- **Choir Members Register**: Self-registration with **Admin Approval** before login/downloads, voice-part filtering, role assignment (`member`, `teacher`, `admin`), suspend/approve controls, and CSV register export.
- **Serving Choir Leaders**: Public leadership showcase (current & past terms) managed by Admin.
- **Event Updates**: Pinned and upcoming choir events (Mass animations, concerts, video shoots, retreats, meetings).
- **Practice Days & Time Updates**: Weekly rehearsal schedule with venues, trainers, focus areas, live **Next Practice** countdown, and special notice banners.
- **Persistent Global Audio Player**: Floating bottom player bar keeps choir recordings playing continuously while you navigate across pages (with seek scrub bar, queue next/prev, volume control, and download shortcut).
- **Quick Search (`Ctrl+K` / `⌘K`)**: Instant modal search across recordings, music videos, music notes, events, and serving leaders.
- **Saved Favorites & Inline Score Preview**: Approved members can bookmark music notes, recordings, videos, and photos into their Member Hub **Saved Favorites** tab and preview PDF/image scores in-browser before downloading.
- **Event RSVPs & Calendar Export**: Approved members can RSVP to upcoming Masses, concerts, and shoots; anyone can download `.ics` calendar invites directly.
- **Admin Control Panel (`/admin`) & Member Hub (`/portal`)**: Dedicated React dashboards with **voice-part & download analytics charts**, **drag-and-drop file uploads with live progress bars**, **inline edit forms** (events, schedules, leaders), **Add Member modal**, CSV export, and printable choir register — plus Django Admin backup at `/django-admin/`.

---

## Project Structure

```text
our_lady_of_fatima_choir/
├── backend/                # Django 6 + DRF + SimpleJWT + Neon config
│   ├── config/             # settings.py, urls.py, wsgi.py, asgi.py
│   ├── accounts/           # Custom User model, JWT auth, members register, CSV export
│   ├── choir/              # Leaders, Events, PracticeSchedule, Recordings, Videos, Gallery, MusicNotes
│   ├── .env.example        # Copy to .env and paste your Neon DATABASE_URL
│   └── requirements.txt
└── frontend/               # React 19 + Vite + Tailwind CSS v4 + React Router
    ├── src/api/            # Axios client with JWT refresh + protected blob downloads
    ├── src/context/        # AuthContext & ToastContext
    ├── src/components/     # Navbar, Footer, ProtectedRoute, PageHeader, etc.
    └── src/pages/          # Public, Member Hub, Auth, and Admin Control Panel pages
```

---

## 1. Backend Setup (Django + Neon PostgreSQL)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

### Connecting to Neon PostgreSQL
1. Create a free project at https://neon.tech.
2. Copy your PostgreSQL connection string (it starts with `postgresql://...` and includes `?sslmode=require`).
3. Paste it into `backend/.env`:
   ```env
   DATABASE_URL=postgresql://USER:PASSWORD@ep-your-project.region.aws.neon.tech/neondb?sslmode=require
   ```
   *(If `DATABASE_URL` is left blank in local dev, Django automatically falls back to local SQLite `db.sqlite3` so you can test right away.)*

### Run Migrations, Seed Sample Data & Start Server

```bash
python manage.py migrate
python manage.py seed_choir
python manage.py runserver
```

API runs at: `http://127.0.0.1:8000/api/`  
Health check: `http://127.0.0.1:8000/api/health/` (shows `neon-postgresql` or `sqlite-dev-fallback`)  
Django Admin: `http://127.0.0.1:8000/django-admin/`

---

## 2. Frontend Setup (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: `http://localhost:5173` (proxying `/api` and `/media` to `http://127.0.0.1:8000` during dev).

---

## 3. Demo Accounts (Created by `seed_choir`)

| Role | Username | Password | Notes |
| --- | --- | --- | --- |
| **Admin** | `admin` | `ChangeMe123!` | Full control over portal & member approvals |
| **Teacher / Trainer** | `choirmaster` | `Trainer123!` | Can upload/manage music notes + download all |
| **Approved Member** | `mary_w` | `Member123!` | Can view register & download all files |
| **Pending Member** | `faith_n` | `Member123!` | Blocked from login until approved by Admin |

> Change default passwords before deploying to production!

---

## 4. Key API Endpoints

| Area | Endpoint | Access |
| --- | --- | --- |
| Auth | `POST /api/auth/register/` | Public (awaits approval) |
| Auth | `POST /api/auth/login/` | Approved members & Admin |
| Auth | `POST /api/auth/refresh/` / `logout/` | Authenticated |
| Profile | `GET, PATCH /api/auth/me/` | Authenticated |
| Members Register | `/api/auth/members/` | Read: Approved; Write/Approve/CSV: Admin |
| Recordings | `/api/recordings/` + `/<id>/download/` | Read: Public; Download: Approved; Write: Admin |
| Music Videos | `/api/videos/` + `/<id>/download/` | Read: Public; Download: Approved; Write: Admin |
| Choir Images | `/api/gallery/` + `/<id>/download/` | Read: Public; Download: Approved; Write: Admin |
| Music Notes | `/api/music-notes/` + `/<id>/download/` | Read: Public; Download: Approved; Upload: Teacher/Admin |
| Leaders | `/api/leaders/` | Read: Public; Write: Admin |
| Events | `/api/events/` | Read: Public; Write: Admin |
| Practice Schedule | `/api/practice-schedules/` | Read: Public; Write: Admin |
| Stats | `GET /api/stats/` | Public summary (+ admin analytics) |

---

## Production Notes

- **Media storage**: Neon is a PostgreSQL database (ideal for metadata, accounts, events, schedules, and links). For production file hosting of large audio, video, PDF notes, and images, swap Django's `DEFAULT_FILE_STORAGE` / `STORAGES["default"]` to **Cloudinary**, **Cloudflare R2**, or **AWS S3**.
- **Environment**: Set `DEBUG=False`, a strong `SECRET_KEY`, and your deployed domain in `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, and `CSRF_TRUSTED_ORIGINS`.
