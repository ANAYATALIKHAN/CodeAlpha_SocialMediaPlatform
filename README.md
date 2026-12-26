# ConnectHub – Social Media Platform

A mini social network with profiles, posts, comments, likes and follows.
CodeAlpha Full Stack Development Internship – Task 2.

**Developed by:** Anayat Ali Khan  
**Internship:** CodeAlpha Full Stack Development Internship – Task 2

## Features
Registration, login and logout (JWT, bcrypt) · profiles with picture and bio · text and image posts with edit and delete · likes · comments · follow and unfollow · followers and following lists · user search · responsive layout.

## Tech stack
HTML5, CSS3, Vanilla JavaScript · Node.js, Express · MongoDB, Mongoose · Multer, Cloudinary

## Structure
- `frontend/`: 7 HTML pages, `css/style.css`, `js/` (`config.js`, `api.js`, `app.js`)
- `backend/`: `config/`, `models/`, `controllers/`, `routes/`, `middleware/`, `utils/`
- `tests/`: API, image storage and browser tests

## Run locally
Needs Node.js 20+ and MongoDB (local or Atlas).

```bash
npm install
cp .env.example .env     # Windows: copy .env.example .env
npm run dev              # or: npm start
```
Set `MONGODB_URI` and `JWT_SECRET` in `.env` before starting, then open http://localhost:5000. Express serves the frontend too, so there is no separate frontend command.

## MongoDB Atlas
1. Create a free cluster and a database user.
2. Under Network Access, allow your IP address (and your host's outbound addresses).
3. Copy the Node.js connection string, add `/connecthub` before the `?`, and set it as `MONGODB_URI`.

## API
| Method | Route | Body / header |
|---|---|---|
| POST | /api/auth/register | name, username, email, password, confirmPassword |
| POST | /api/auth/login | identifier (email or username), password |
| GET | /api/auth/me | Authorization: Bearer token |
| GET | /api/users?q= | search users |
| GET | /api/users/:id, /posts, /followers, /following | |
| PUT | /api/users/profile | name, username, bio, avatar (file) |
| POST | /api/users/:id/follow | toggles follow |
| GET, POST | /api/posts | content, image (file) |
| GET, PUT, DELETE | /api/posts/:id | owner only for changes |
| POST | /api/posts/:id/like | toggles like |
| GET, POST | /api/posts/:id/comments | text |
| DELETE | /api/comments/:id | owner only |

List endpoints accept `page` and `limit` (max 50). All user, post and comment routes need a token.

## Testing
Use a disposable database: tests erase it.
```bash
# set TEST_MONGODB_URI, for example mongodb://127.0.0.1:27017/connecthub_test
npm test
# browser test: pip install playwright && playwright install chromium
# start the app with PORT=5066 and an empty database, then:
python tests/e2e.py
```

## Deployment
1. Create accounts for MongoDB Atlas, Cloudinary (permanent images) and Render.
2. Push this folder to GitHub (never commit `.env`).
3. In Render, create a Blueprint from the repository (`render.yaml`) and enter the requested values. This one service hosts both API and frontend. Production will not start without Cloudinary.
4. Open `/api/health`, then register, post an image and redeploy to confirm the image remains.

**Optional separate static frontend:** publish `frontend/` (Netlify, Vercel or similar), set `window.API_ORIGIN` in `js/config.js` to the backend URL (no trailing slash), and set `CLIENT_ORIGIN` on the backend to the frontend origin.

## Screenshots
Add your own after running the app: feed, profile, discover and mobile view (for example in `docs/`).

## Future improvements
Notifications, direct messages, password reset.

## Developer
Developed by **Anayat Ali Khan**, Software Developer, AI Developer and Full-Stack Developer. This internship project is not owned or officially endorsed by CodeAlpha.
