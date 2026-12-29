# HoldMySeat---Concurrency-Safe-Movie-Ticket-Booking
Movie ticket booking with atomic seat claims, expiring holds, idempotent checkout, and live seat updates (MERN)

## Run the booking demo

Start the [Backend](Backend/README.md) and [Frontend](Frontend/README.md) in separate terminals. Each folder uses `npm ci` followed by `npm run dev`. Open [HoldMySeat](http://localhost:5173).

You can book as a guest. The app uses sample showtimes and simulated payments. Seat availability refreshes every four seconds. Local file storage is the default, with MongoDB available through the backend configuration.
