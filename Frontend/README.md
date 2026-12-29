# HoldMySeat frontend

React and Vite run the website. Start the [backend](../Backend/README.md) first.

## Run locally

Use Node 22.14 or later. In a second terminal, run these commands from Frontend.

```sh
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). The default API is `http://localhost:9000/api/v1`. To change it, copy `.env.example` to `.env`, edit `VITE_BACKEND_URL` and restart Vite. Use the same hostname for both apps so the browser can send the session cookie.

## Try a booking

1. Choose a city. Mumbai is the default.
2. Search for a movie or browse by cinema. Choose a date and show.
3. Pick up to ten seats. On phones, swipe sideways to see the whole row.
4. Continue as a guest or sign in. The server holds your seats for up to five minutes.
5. Check the total and confirm the demo payment. Print the ticket or open **My Bookings**.

No money moves. Guest tickets are linked to this browser session. Create an account before signing out to keep them. **Explore** opens BookMyShow for categories outside this movie demo.

## Where to look

| File in src | What it does |
| --- | --- |
| App.jsx, main.jsx | Set up routes, account state and API caching |
| components/shared/Header.jsx, Footer.jsx | Keep the original branding and navigation |
| pages/Movies.jsx | Home, search results, filters, watchlist and details |
| pages/Shows.jsx | Group showtimes by cinema or movie |
| pages/Booking.jsx | Refresh seats every four seconds, show the timer and print tickets |
| pages/Account.jsx, components/Auth.jsx | Profile, sign-in, registration and booking history |
| apis/index.js | Send requests and handle API errors |
| index.css, App.css | Shared styles and responsive layouts |

## Step 1 record · 30 Dec 2026

Replaced the starter routes with the booking flow. The city and watchlist stay on this device. Accounts and tickets come from the API.

The [Mumbai listings](https://in.bookmyshow.com/explore/movies-mumbai) are a snapshot. The API provides the artwork links. `public/films` caches each poster and its matching `wide-` backdrop. The original assets and sample constants remain in `src`. Edit the [API catalogue](../Backend/src/scripts/movies.json) to change the live app's films. Featured trailer links are in `pages/Movies.jsx`.

Run `npm run lint` and `npm run build` before handing off changes. Use `npm run preview` to check the built site.
