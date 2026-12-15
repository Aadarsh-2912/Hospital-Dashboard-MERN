import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import ErrorHandler from "../middlewares/error.js";

export const hashPassword = (plain) => bcrypt.hash(plain, 10);
export const checkPassword = (plain, hash) => (hash ? bcrypt.compare(plain, hash) : Promise.resolve(false));

export const assertPassword = (password) => {
  const value = String(password ?? "");
  if (value.length < 8) throw new ErrorHandler("Password must be at least 8 characters.", 400);
  if (value.length > 72) throw new ErrorHandler("Password must be 72 characters or fewer.", 400);
};

/** Readable temporary password, e.g. "Maple-4821-Tiger". */
export const generatePassword = () => {
  const words = ["Maple", "River", "Cedar", "Tiger", "Amber", "Lotus", "Coral", "Falcon", "Orchid", "Harbor"];
  const pick = () => words[crypto.randomInt(words.length)];
  return `${pick()}-${crypto.randomInt(1000, 10000)}-${pick()}`;
};
