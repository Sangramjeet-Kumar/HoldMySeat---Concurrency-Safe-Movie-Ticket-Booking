import mongoose from "mongoose";
import fs from "node:fs";
import path from "node:path";
import type { Show } from "./scripts/seed-shows";

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export interface User {
  _id: string;
  name: string;
  email?: string;
  password?: string;
  token: string;
  expires: number;
}

export interface Reservation {
  id: string;
  owner: string;
  seats: string[];
  show: Show;
  expires: number;
  base: number;
  tax: number;
  total: number;
  confirmed?: number;
}

interface Inventory {
  _id: string;
  version: number;
  reservations: Reservation[];
}

const folder = process.env.DATA_DIR || path.resolve("data");
const users = () => mongoose.connection.collection<User>("users");
const inventory = () => mongoose.connection.collection<Inventory>("inventory");
const mongo = Boolean(process.env.MONGO_CONNECTION_STRING);

export async function connect() {
  if (!mongo) return fs.mkdirSync(folder, { recursive: true });
  await mongoose.connect(process.env.MONGO_CONNECTION_STRING!);
  await users().createIndex({ email: 1 }, { unique: true, sparse: true });
  await users().createIndex({ token: 1 });
  await inventory().createIndex({ "reservations.owner": 1 });
}

// Local mode runs in one Node process. Replace each file only after a full write.
function read<T>(file: string): T[] {
  const location = path.join(folder, file);
  return fs.existsSync(location) ? JSON.parse(fs.readFileSync(location, "utf8")) : [];
}

function write(file: string, data: unknown) {
  const location = path.join(folder, file);
  fs.writeFileSync(location + ".tmp", JSON.stringify(data), { mode: 0o600 });
  fs.renameSync(location + ".tmp", location);
}

export async function findUser(field: "email" | "token", value: string) {
  if (mongo) return users().findOne({ [field]: value });
  return read<User>("users.json").find(user => user[field] === value);
}

export async function saveUser(user: User) {
  if (mongo) {
    await users().replaceOne({ _id: user._id }, user, { upsert: true });
    return;
  }
  const others = read<User>("users.json").filter(item => item._id !== user._id);
  if (user.email && others.some(item => item.email === user.email))
    throw new ApiError(409, "This email is already registered.");
  write("users.json", [...others, user]);
}

export async function reservations(id: string) {
  const data = mongo ? await inventory().findOne({ _id: id })
    : read<Inventory>("shows.json").find(item => item._id === id);
  return data?.reservations || [];
}

export async function history(owner: string) {
  const shows = mongo ? await inventory().find({ "reservations.owner": owner }).toArray()
    : read<Inventory>("shows.json");
  return shows.flatMap(item => item.reservations)
    .filter(r => r.owner === owner && r.confirmed)
    .sort((a, b) => b.confirmed! - a.confirmed!);
}

// Each show has one version. If another request wins the write, check the seats again.
export async function changeShow<T>(id: string, change: (rows: Reservation[]) => T) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const local = mongo ? [] : read<Inventory>("shows.json");
    const original = mongo ? await inventory().findOne({ _id: id }) : local.find(s => s._id === id);
    const rows = (original?.reservations || []).filter(r => r.confirmed || r.expires > Date.now());
    const result = change(rows);
    const next = { _id: id, version: (original?.version || 0) + 1, reservations: rows };
    if (!mongo) {
      write("shows.json", [...local.filter(s => s._id !== id), next]);
      return result;
    }
    if (original) {
      const update = await inventory().replaceOne({ _id: id, version: original.version }, next);
      if (update.matchedCount) return result;
    } else {
      try {
        await inventory().insertOne(next);
        return result;
      } catch (error) {
        if (!(error instanceof mongoose.mongo.MongoServerError && error.code === 11000)) throw error;
      }
    }
  }
  throw new ApiError(409, "Seats changed. Please try again.");
}
