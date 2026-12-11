import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// Mock Prisma Client
vi.mock("../prisma/client.ts", () => ({
    default: {
        user: {
            findFirst: vi.fn(),
            findUnique: vi.fn(),
            create: vi.fn(),
        },
        refreshToken: {
            create: vi.fn(),
            deleteMany: vi.fn(),
        },
    },
}));

import app from "../app.ts";
import prisma from "../prisma/client.ts";

describe("Auth & Security Tests", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        process.env.JWT_SECRET = "test-jwt-secret-key";
    });

    // Unit-test password hash
    it("hashes and verifies password correctly with bcrypt", async () => {
        const plainPassword = "StrongPassword123";
        const hash = await bcrypt.hash(plainPassword, 10);

        expect(hash).not.toBe(plainPassword);
        const isMatch = await bcrypt.compare(plainPassword, hash);
        expect(isMatch).toBe(true);
    });

    // Unit-test JWT token
    it("generates and verifies a valid JWT token", () => {
        const payload = { sub: 1, username: "testuser" };
        const token = jwt.sign(payload, process.env.JWT_SECRET!, {
            expiresIn: "15m",
        });

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET!,
        ) as unknown as {
            sub: number;
            username: string;
        };

        expect(decoded.sub).toBe(1);
        expect(decoded.username).toBe("testuser");
    });

    // Integration-test: POST /auth/register with valid data 201
    it("POST /auth/register returns 201 and tokens for valid user data", async () => {
        vi.mocked(prisma.user.findFirst).mockResolvedValueOnce(null);
        vi.mocked(prisma.user.create).mockResolvedValueOnce({
            id: 1,
            username: "ivan_petrenko",
            email: "ivan@example.com",
            name: "Іван",
        } as never);
        vi.mocked(prisma.refreshToken.create).mockResolvedValueOnce(
            {} as never,
        );

        const response = await request(app).post("/auth/register").send({
            username: "ivan_petrenko",
            email: "ivan@example.com",
            password: "Password123",
            name: "Іван",
        });

        expect(response.status).toBe(201);
        expect(response.body.user.username).toBe("ivan_petrenko");
        expect(response.body.accessToken).toBeDefined();
        expect(response.body.refreshToken).toBeDefined();
    });

    // Integration-test: POST /auth/login invalid password 401
    it("POST /auth/login returns 401 when password is incorrect", async () => {
        const hashedPassword = await bcrypt.hash("CorrectPassword123", 10);

        vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
            id: 1,
            username: "ivan_petrenko",
            email: "ivan@example.com",
            name: "Іван",
            password: hashedPassword,
        } as never);

        const response = await request(app).post("/auth/login").send({
            username: "ivan_petrenko",
            password: "WrongPassword999",
        });

        expect(response.status).toBe(401);
        expect(response.body.error).toBe("Invalid credentials");
    });
});
