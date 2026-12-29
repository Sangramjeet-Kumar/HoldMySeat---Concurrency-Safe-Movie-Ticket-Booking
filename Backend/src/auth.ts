import { Request, Response, Router } from "express";
import { randomBytes, randomUUID, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";
import { ApiError, User, findUser, saveUser } from "./store";

const derive = promisify(scrypt);
const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const maxAge = 7 * 86400000;
const cookie = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production" };
const name = z.string().trim().min(2).max(60);
const credentials = z.object({
  email: z.string().trim().email().max(254).toLowerCase(),
  password: z.string().min(8).max(128),
});
const profile = (user: User) => ({ name: user.name, email: user.email, id: user._id });

export async function current(req: Request) {
  const token = req.cookies.session;
  if (typeof token !== "string") return;
  const user = await findUser("token", digest(token));
  return user && user.expires > Date.now() ? user : undefined;
}

export async function requireUser(req: Request) {
  const user = await current(req);
  if (!user) throw new ApiError(401, "Please sign in or continue as a guest.");
  return user;
}

async function signIn(res: Response, data: Omit<User, "token" | "expires">) {
  const token = randomBytes(32).toString("hex");
  const user = { ...data, token: digest(token), expires: Date.now() + maxAge };
  await saveUser(user);
  res.cookie("session", token, { ...cookie, maxAge }).json(profile(user));
}

export const auth = Router();
auth.get("/me", async (req, res) => {
  const user = await current(req);
  res.json(user ? profile(user) : null);
});
auth.patch("/me", async (req, res) => {
  const user = await requireUser(req);
  user.name = name.parse(req.body?.name);
  await saveUser(user);
  res.json(profile(user));
});
auth.post("/guest", async (req, res) => {
  const user = await current(req);
  if (user) return void res.json(profile(user));
  await signIn(res, { _id: randomUUID(), name: "Guest" });
});
auth.post("/signup", async (req, res) => {
  const data = credentials.extend({ name }).parse(req.body);
  const user = await current(req);
  const salt = randomBytes(16).toString("hex");
  const key = await derive(data.password, salt, 64) as Buffer;
  await signIn(res, {
    _id: user && !user.email ? user._id : randomUUID(),
    name: data.name, email: data.email, password: salt + "." + key.toString("hex"),
  });
});
auth.post("/login", async (req, res) => {
  const data = credentials.parse(req.body);
  const user = await findUser("email", data.email);
  const [salt, hash] = user?.password?.split(".") || ["missing", ""];
  const key = await derive(data.password, salt, 64) as Buffer;
  if (!user || !hash || !timingSafeEqual(key, Buffer.from(hash, "hex")))
    throw new ApiError(401, "Email or password is incorrect.");
  await signIn(res, user);
});
auth.post("/logout", async (req, res) => {
  const user = await current(req);
  if (user) await saveUser({ ...user, expires: 0 });
  res.clearCookie("session", cookie).json(null);
});
