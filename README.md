# Learn AI LMS

Monorepo for an LMS-style product: a **Next.js 15** frontend (App Router) and a **Django 6 + Django REST Framework** API under `backend/`.

## Frontend

```bash
npm install
npm run dev
```

- Production check: `npm run lint` and `npm run build`
- Optional API base URL: copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_API_URL` (for example `http://127.0.0.1:8000`) when the Django server is running.

## Backend

```bash
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1   # Windows
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo_users
python manage.py runserver
```

Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_API_URL=http://127.0.0.1:8000` so Next **BFF** routes proxy auth to Django.

### Auth (BFF)

The browser only calls Next (`/api/auth/login`, `/register`, `/me`, `/logout`). Next forwards to Django and stores **JWT** in httpOnly cookies:

| Next route | Django endpoint |
|------------|-----------------|
| `POST /api/auth/login` | `POST /api/auth/login/` |
| `POST /api/auth/register` | `POST /api/auth/register/` |
| `GET /api/auth/me` | `GET /api/auth/me/` |
| `POST /api/auth/logout` | `POST /api/auth/logout/` |

Demo accounts (after `seed_demo_users`): `student@learnai.dev`, `instructor@learnai.dev`, `admin@learnai.dev` — password `password123`.

If `NEXT_PUBLIC_API_URL` is unset, auth falls back to in-memory demo users in Next.

### Courses & progress

- `GET /api/courses/` and `GET /api/courses/<slug>/` — published catalog (lesson `isCompleted` / `isLocked` when authenticated + enrolled).
- `GET /api/enrollments/me/` — student enrollments with progress %.
- `POST /api/enrollments/` — enroll (`{ "courseSlug": "..." }`).
- `POST /api/courses/<slug>/lessons/<id>/complete/` — mark lesson complete (sequential unlock).
- Next BFF: `/api/enrollments`, `/api/progress/complete`.
- Admin: `http://127.0.0.1:8000/admin/` — create instructors, courses, and lessons.
- `python manage.py seed_demo_enrollments` — enroll demo student in first published course.

Database: **SQLite** (`backend/db.sqlite3`) for local dev.

Environment variables are documented in `.env.example` and `backend/config/settings.py` (`DJANGO_*`).
