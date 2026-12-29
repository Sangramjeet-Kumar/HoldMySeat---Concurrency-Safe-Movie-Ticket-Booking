# HoldMySeat backend

Express and TypeScript serve the movie list, accounts, showtimes and demo tickets.

## Run locally

Use Node 22.14 or later. Run these commands from Backend.

```sh
npm ci
npm run dev
```

Open the [catalogue](http://localhost:9000/api/v1/catalog) to check the server. Then start the [frontend](../Frontend/README.md).

By default one API process saves users and seat reservations in `data/`. No database setup or seed commands are needed. Keep this private folder out of Git.

To use MongoDB, copy `.env.example` to `.env`, set `MONGO_CONNECTION_STRING=mongodb://127.0.0.1:27017/holdmyseat`, start MongoDB and restart the API. This switches storage. Existing local tickets stay in the files. Use a separate development database.

## How a booking works

1. `src/scripts` loads the movie snapshot and 20 cities. It generates seven days of demo shows in India time and skips screenings that have started.
2. `src/auth.ts` sets a seven-day session cookie for a guest or a registered user. Signing in again replaces the previous session.
3. `src/booking.ts` checks all requested seats together. It uses the row prices in `src/utils/index.ts` and adds 5% demo tax.
4. `src/store.ts` saves one inventory per show. Local mode needs one server process. MongoDB checks a version number before saving. If two people choose the same seat, only one hold succeeds.
5. A hold lasts five minutes or until showtime, whichever comes first. Changing seats releases the hold. Confirming twice returns the same ticket.

## API map

All paths below start with `/api/v1`. Send JSON and include the session cookie.

| Request | Purpose |
| --- | --- |
| GET /catalog | Movies, city names and today's date |
| GET /theaters?city=Mumbai | Cinemas in a city |
| GET /shows | Pass city and date (YYYY-MM-DD). Optionally filter by movie or theater ID |
| GET /shows/:id | Seat rows, prices and unavailable seats |
| POST /guest, /signup, /login, /logout | Start or end a session |
| GET or PATCH /me | Read the profile or update the name |
| POST /shows/:id/holds | Send `{"seats":["B4","B5"]}` |
| GET or DELETE /shows/:id/holds/:key | Resume or release a hold |
| POST /shows/:id/holds/:key/confirm | Confirm the demo payment |
| GET /bookings | Read this account's confirmed tickets |

## Step 1 record · 30 Dec 2026

Repaired the missing model imports and replaced the old destructive seed scripts with a read-only catalogue. Update `src/scripts/movies.json` to refresh the [Mumbai movie snapshot](https://in.bookmyshow.com/explore/movies-mumbai). Keep movie IDs stable so old tickets still match. Theatre times and prices are samples.

Run `npm test` for the build and five API tests. They cover browsing, invalid seats, concurrent holds, expiry and accounts. Set `TEST_MONGOD` to a local mongod executable to run them on a temporary MongoDB instance. Use `npm run build` then `npm start` to run compiled JavaScript.

This is a local demo. Real payment processing, Redis, socket updates and deployment are outside this step.
