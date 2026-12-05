import type { Request, Response, NextFunction } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import prisma from "../../prisma/client.ts";

// Helper to retrieve JWT secret from environment variables
const getJwtSecret = (): string => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error("JWT_SECRET is not defined in environment variables");
    }
    return secret;
};

// Helper to generate access (15m) and refresh (7d) JWT pair
const generateTokens = (user: { id: number; username: string }) => {
    const secret = getJwtSecret();
    const payload = { sub: user.id, username: user.username };

    const accessToken = jwt.sign(payload, secret, { expiresIn: "15m" });
    const refreshToken = jwt.sign(payload, secret, { expiresIn: "7d" });

    return { accessToken, refreshToken };
};

// POST /auth/register
export const register = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const { username, email, password, name } = req.body;

        const existingUser = await prisma.user.findFirst({
            where: {
                OR: [{ username }, { email }],
            },
        });

        if (existingUser) {
            return res.status(409).json({
                error: "Username or email already taken",
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await prisma.user.create({
            data: {
                username,
                email,
                password: hashedPassword,
                name,
            },
            select: {
                id: true,
                username: true,
                email: true,
                name: true,
            },
        });

        const { accessToken, refreshToken } = generateTokens(user);

        await prisma.refreshToken.create({
            data: {
                token: refreshToken,
                userId: user.id,
            },
        });

        return res.status(201).json({
            user,
            accessToken,
            refreshToken,
        });
    } catch (error) {
        next(error);
    }
};

// POST /auth/login
export const login = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const { username, password } = req.body;

        const user = await prisma.user.findUnique({
            where: { username },
        });

        if (!user) {
            return res.status(401).json({ error: "Invalid credentials" });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ error: "Invalid credentials" });
        }

        const { accessToken, refreshToken } = generateTokens(user);

        await prisma.refreshToken.deleteMany({ where: { userId: user.id } });
        await prisma.refreshToken.create({
            data: {
                token: refreshToken,
                userId: user.id,
            },
        });

        return res.status(200).json({
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                name: user.name,
            },
            accessToken,
            refreshToken,
        });
    } catch (error) {
        next(error);
    }
};

// POST /auth/refresh
export const refresh = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const { refreshToken } = req.body;
        const secret = getJwtSecret();

        let decoded: { sub: number; username: string };
        try {
            decoded = jwt.verify(refreshToken, secret) as unknown as {
                sub: number;
                username: string;
            };
        } catch {
            return res
                .status(401)
                .json({ error: "Invalid or expired refresh token" });
        }

        const storedToken = await prisma.refreshToken.findUnique({
            where: { token: refreshToken },
        });

        if (!storedToken) {
            return res.status(401).json({ error: "Refresh token not found" });
        }

        const tokens = generateTokens({
            id: decoded.sub,
            username: decoded.username,
        });

        await prisma.refreshToken.delete({ where: { id: storedToken.id } });
        await prisma.refreshToken.create({
            data: {
                token: tokens.refreshToken,
                userId: decoded.sub,
            },
        });

        return res.status(200).json(tokens);
    } catch (error) {
        next(error);
    }
};

// POST /auth/logout
export const logout = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const userId = req.user?.sub;

        if (!userId) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        await prisma.refreshToken.deleteMany({
            where: { userId },
        });

        return res.status(204).end();
    } catch (error) {
        next(error);
    }
};

// GET /auth/me
export const getMe = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const userId = req.user?.sub;

        if (!userId) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                username: true,
                email: true,
                name: true,
                createdAt: true,
            },
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        return res.status(200).json(user);
    } catch (error) {
        next(error);
    }
};
