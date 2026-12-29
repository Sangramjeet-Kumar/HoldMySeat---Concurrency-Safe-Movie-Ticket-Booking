import express, { ErrorRequestHandler } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { ZodError } from "zod";
import { ApiError } from "./store";
import { movies } from "./scripts/seed-movies";
import { cities } from "./scripts/seed-theaters";
import { schedule, today, venues } from "./scripts/seed-shows";
import { auth } from "./auth";
import { booking } from "./booking";

const app = express();
const origins = [process.env.FRONTEND_URL, "http://localhost:5173", "http://localhost:4173",
  "http://127.0.0.1:5173", "http://127.0.0.1:4173"].filter((s): s is string => !!s);
app.use(cors({ credentials: true, origin: origins }));
app.use(cookieParser());
app.use(express.json({ limit: "12kb" }));
app.get("/", (_, res) => { res.json({ message: "Welcome to HoldMySeat API" }); });

const api = express.Router();
api.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.headers.origin && !origins.includes(req.headers.origin))
    throw new ApiError(403, "Unknown frontend origin.");
  next();
});
api.get("/catalog", (_, res) => {
  res.json({ movies, cities: cities.map(c => c.name), today: today() });
});
api.get("/theaters", (req, res) => {
  res.json(venues(String(req.query.city)));
});
api.get("/shows", (req, res) => {
  const { city, date, movie, theater } = req.query;
  if (typeof city !== "string" || typeof date !== "string" || !venues(city).length ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ApiError(400, "Choose a city and date.");
  res.json(schedule(city, date, movie && String(movie), theater && String(theater)));
});
api.use(auth, booking);
app.use("/api/v1", api);
app.use(() => { throw new ApiError(404, "Page not found."); });

const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ApiError) res.status(error.status).json({ message: error.message });
  else if (error instanceof ZodError || error.status === 400)
    res.status(400).json({ message: "Check the details and try again." });
  else if (error.code === 11000) res.status(409).json({ message: "This email is already registered." });
  else {
    console.error(error.message);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
};
app.use(handleError);
export default app;
