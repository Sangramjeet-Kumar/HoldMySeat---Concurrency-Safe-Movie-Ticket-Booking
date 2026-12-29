import { Router } from "express";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { current, requireUser } from "./auth";
import { ApiError, changeShow, history, reservations, Reservation } from "./store";
import { generateSeatLayout } from "./utils";
import { getShow } from "./scripts/seed-shows";

const layout = generateSeatLayout();
const prices = new Map(layout.flatMap(row =>
  row.seats.map(seat => [row.row + seat.number, row.price] as const)));
const selection = z.array(z.string().refine(id => prices.has(id))).min(1).max(10)
  .refine(seats => new Set(seats).size === seats.length);
const expired = () => new ApiError(410, "Your hold expired. Please choose seats again.");
export const booking = Router();

booking.get("/shows/:id", async (req, res) => {
  const show = getShow(req.params.id);
  if (!show) throw new ApiError(404, "This screening is no longer available.");
  const rows = await reservations(show.id);
  const user = await current(req);
  const currentHold = rows.find(r => !r.confirmed && r.expires > Date.now() && r.owner === user?._id);
  res.json({
    show, layout, currentHold,
    booked: rows.filter(r => r.confirmed).flatMap(r => r.seats),
    held: rows.filter(r => !r.confirmed && r.expires > Date.now()).flatMap(r => r.seats),
  });
});

booking.post("/shows/:id/holds", async (req, res) => {
  const user = await requireUser(req);
  const seats = selection.parse(req.body?.seats);
  const show = getShow(req.params.id);
  if (!show) throw new ApiError(404, "This screening is no longer available.");
  const base = seats.reduce((sum, seat) => sum + prices.get(seat)!, 0);
  const tax = base * 5 / 100;
  const hold = await changeShow(show.id, rows => {
    const existing = rows.find(r => !r.confirmed && r.owner === user._id);
    if (existing) rows.splice(rows.indexOf(existing), 1);
    if (rows.some(r => r.seats.some(seat => seats.includes(seat))))
      throw new ApiError(409, "Some seats are no longer available. Please choose again.");
    const row: Reservation = {
      id: randomUUID(), owner: user._id, show, seats, base, tax, total: base + tax,
      expires: Math.min(Date.now() + 300000, show.startsAt),
    };
    rows.push(row);
    return row;
  });
  res.status(201).json(hold);
});

booking.get("/shows/:id/holds/:key", async (req, res) => {
  const user = await requireUser(req);
  const row = (await reservations(req.params.id)).find(r => r.id === req.params.key && r.owner === user._id);
  if (!row || (!row.confirmed && row.expires <= Date.now())) throw expired();
  res.json(row);
});

booking.delete("/shows/:id/holds/:key", async (req, res) => {
  const user = await requireUser(req);
  await changeShow(req.params.id, rows => {
    const i = rows.findIndex(r => r.id === req.params.key && r.owner === user._id && !r.confirmed);
    if (i < 0) throw expired();
    rows.splice(i, 1);
  });
  res.status(204).end();
});

booking.post("/shows/:id/holds/:key/confirm", async (req, res) => {
  const user = await requireUser(req);
  const ticket = await changeShow(req.params.id, rows => {
    const row = rows.find(r => r.id === req.params.key && r.owner === user._id);
    if (!row) throw expired();
    // A retry after a lost response returns the same booking.
    if (!row.confirmed) row.confirmed = Date.now();
    return row;
  });
  res.json(ticket);
});

booking.get("/bookings", async (req, res) => {
  res.json(await history((await requireUser(req))._id));
});
