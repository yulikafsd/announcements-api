import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

// Payload structure for JWT-token
export interface JwtPayload {
    sub: number;
    username: string;
}

// Extend Request in Express, for TypeScript to know about req.user
declare global {
    namespace Express {
        interface Request {
            user?: JwtPayload;
        }
    }
}

export const authenticate = (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res
            .status(401)
            .json({ error: "Access token is missing or invalid" });
    }

    const token = authHeader.split(" ")[1];
    const secret = process.env.JWT_SECRET;

    if (!secret) {
        throw new Error("JWT_SECRET is not defined in environment variables");
    }

    try {
        const decoded = jwt.verify(token, secret) as unknown as JwtPayload;
        req.user = decoded;
        next();
    } catch {
        return res
            .status(401)
            .json({ error: "Invalid or expired access token" });
    }
};
