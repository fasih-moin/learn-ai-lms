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
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

- Admin: `http://127.0.0.1:8000/admin/` — create instructors, courses, and lessons.
- Published courses API (JSON aligned with the frontend `Course` type):
  - `GET /api/courses/`
  - `GET /api/courses/<slug>/`

Environment variables (optional) are documented in the root `.env.example` and in `backend/config/settings.py` (`DJANGO_*`).

## Status

The UI is feature-complete for the current milestone (demo auth, mock data, AI route handlers in Next). The Django app provides the first real persistence layer (users with roles, courses, lessons) and read-only catalogue endpoints; wiring the Next app to prefer `backendApi` over mocks is the next integration step.
