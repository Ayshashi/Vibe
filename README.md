# Vibe

A full-stack social media web app , built with Django and vanilla HTML/CSS/JavaScript.

![Python](https://img.shields.io/badge/Python-3.13-blue)
![Django](https://img.shields.io/badge/Django-6.0-green)
![DRF](https://img.shields.io/badge/Django%20REST%20Framework-3.17-red)

---

## Features

- User registration and login with token authentication
- Create, view, and delete posts (text + images)
- Like posts and view who liked them
- Comment on posts and delete your own comments
- Follow and unfollow users
- Remove followers from your own profile
- Stories (24-hour expiry) with viewer tracking
- Search users by username
- Edit profile — username, bio, and profile photo
- Dark mode / light mode toggle
- Responsive design (mobile, tablet, desktop)

---

## Tech Stack

**Backend**
- Python 3.13
- Django 6.0
- Django REST Framework 3.17
- SQLite (default Django database)
- Pillow 12.1 (image uploads)
- django-cors-headers 4.9

**Frontend**
- HTML, CSS, JavaScript (no framework, no build step)
- Inter font (Google Fonts)

---

## Project Structure

```
vibe/
├── README.md
├── backend/
│   ├── manage.py
│   ├── requirements.txt
│   ├── db.sqlite3
│   ├── social_media/
│   │   ├── settings.py
│   │   ├── urls.py
│   │   └── wsgi.py
│   ├── users/
│   │   ├── models.py
│   │   ├── views.py
│   │   ├── serializers.py
│   │   ├── urls.py
│   │   └── urls_auth.py
│   ├── posts/
│   │   ├── models.py
│   │   ├── views.py
│   │   ├── serializers.py
│   │   ├── urls_posts.py
│   │   └── urls_comments.py
│   └── media/
│       ├── avatars/
│       └── posts/
└── frontend/
    ├── index.html
    ├── login.html
    ├── register.html
    ├── profile.html
    ├── search.html
    ├── create-post.html
    ├── post.html
    ├── favicon/
    │   ├── favicon.svg
    │   ├── favicon-32x32.png
    │   └── favicon-192x192.png
    ├── css/
    │   └── style.css
    └── js/
        ├── api.js
        ├── auth.js
        ├── feed.js
        ├── profile.js
        ├── post.js
        ├── create-post.js
        └── stories.js

```
---
## Demo Credentials

You can log in with any of these accounts to explore the app:

| Username | Password | Email |
|----------|----------|-------|
| alex_turner | demo1234 |alex@vibe.com|
| sarah_chen | demo1234 |sarah@vibe.com|
| mike_ross | demo1234 |mike@vibe.com|
| priya_sharma | demo1234 |priya@vibe.com|
| james_wilson | demo1234 | james@vibe.com|

> All demo accounts share the same password: `demo1234`
---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/Ayshashi/CodeAlpha-Tasks
cd vibe
```

### 2. Set up a virtual environment (recommended)

```bash
python -m venv venv

# Activate on Windows
venv\Scripts\activate

# Activate on Mac/Linux
source venv/bin/activate
```

### 3. Install dependencies

```bash
pip install django djangorestframework django-cors-headers pillow
```

### 4. Run database migrations

```bash
cd backend
python manage.py migrate
```

### 5. Create a superuser (optional, for admin panel)

```bash
python manage.py createsuperuser
```

### 6. Start the backend server

```bash
python manage.py runserver
```

The API will be running at `http://localhost:8000/api/`

### 7. Open the frontend

Open `frontend/index.html` directly in your browser, or use a local server like VS Code Live Server extension.

> Make sure the backend is running before opening the frontend.

---

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register/` | Register a new user |
| POST | `/api/auth/login/` | Login and get token |
| POST | `/api/auth/logout/` | Logout |

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users/<id>/` | Get user profile |
| PATCH | `/api/users/me/` | Update own profile |
| GET | `/api/users/search/?q=` | Search users |
| POST | `/api/users/<id>/follow/` | Follow a user |
| POST | `/api/users/<id>/unfollow/` | Unfollow a user |
| GET | `/api/users/<id>/followers/` | List followers |
| GET | `/api/users/<id>/following/` | List following |
| POST | `/api/users/<id>/remove-follower/` | Remove a follower |

### Posts
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/posts/` | Get all posts |
| POST | `/api/posts/` | Create a post |
| GET | `/api/posts/<id>/` | Get a single post |
| DELETE | `/api/posts/<id>/` | Delete a post |
| POST | `/api/posts/<id>/like/` | Like / unlike a post |
| GET | `/api/posts/<id>/likes/` | Get who liked a post |
| GET | `/api/posts/feed/` | Get posts from followed users |

### Comments
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/comments/?post=<id>` | Get comments for a post |
| POST | `/api/comments/` | Add a comment |
| DELETE | `/api/comments/<id>/` | Delete a comment |

### Stories
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users/stories/` | Get stories feed |
| POST | `/api/users/stories/` | Create a story |
| DELETE | `/api/users/stories/<id>/` | Delete a story |
| GET | `/api/users/<id>/stories/` | Get a user's stories |
| POST | `/api/users/stories/<id>/view/` | Mark story as viewed |
| GET | `/api/users/stories/<id>/viewers/` | Get story viewers |

---

## Environment Notes

- The frontend API base URL is set in `js/api.js` as `const API_BASE = 'http://localhost:8000/api'`. Change this if you deploy to a different host.
- Media files (uploaded images) are served from `/media/` by Django in development.
- CORS is configured via `django-cors-headers` — update `CORS_ALLOWED_ORIGINS` in `settings.py` for production.

---

## Contributing

Pull requests are welcome. For major changes, please open an issue first.

---

## License

MIT
