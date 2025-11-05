# Time Tracker Pro

## Quick start

1. Create MongoDB Atlas cluster and get connection string.
2. Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI`.
3. Start backend:

```bash
cd backend
npm install
npm run start
```

4. Load the extension in Chrome (developer mode):
   - Open `chrome://extensions/`
   - Toggle **Developer mode** ON
   - Click **Load unpacked** and select the `extension/` folder

5. Open the extension popup, configure Backend URL (e.g. `http://localhost:4000/api`) and save.
6. Browse websites. Data is accumulated locally and flushed to backend periodically.

## APIs

- `POST /api/sessions/bulk` - bulk insert sessions
- `GET /api/sessions?sort=seconds&order=desc&skip=0&limit=20` - read with sort/skip/limit
- `PUT /api/sessions/:id` - update (demonstrates updateOne)
- `DELETE /api/sessions/:id` - delete

## Notes

- The backend uses Mongoose and demonstrates `insertMany`, `updateOne`, `deleteOne`, and `find().sort().skip().limit()`.
- You can modify the extension to include user auth or more complex aggregation (e.g., group by origin).


## Search (Exact domain + www)

- In the extension popup, use the search box to type an exact domain (e.g. `youtube.com`).
- The filter implements A2 behavior: it matches both `youtube.com` and `www.youtube.com`.
- Backend API supports `GET /api/sessions?website=youtube.com` which will return records for both `youtube.com` and `www.youtube.com`.
