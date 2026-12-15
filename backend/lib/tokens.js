import jwt from "jsonwebtoken";
import { jwtExpiresIn, jwtSecret } from "./config.js";

export const signToken = (user) => jwt.sign({ sub: user.id, role: user.role }, jwtSecret, { expiresIn: jwtExpiresIn });
export const verifyToken = (token) => jwt.verify(token, jwtSecret);
