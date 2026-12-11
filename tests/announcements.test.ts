import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import app from "../app.ts";
import prisma from "../prisma/client.ts";

// Mock Prisma Client
vi.mock("../prisma/client.ts", () => ({
    default: {
        announcement: {
            count: vi.fn(),
            findMany: vi.fn(),
        },
    },
}));

describe("Announcements Public Endpoints", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    // Integration test: GET /announcements paginated list of announcements 200
    it("GET /announcements returns 200 and paginated list", async () => {
        vi.mocked(prisma.announcement.count).mockResolvedValueOnce(1);
        vi.mocked(prisma.announcement.findMany).mockResolvedValueOnce([
            {
                id: 1,
                title: "Продам велосипед",
                description: "Trek у відмінному стані",
                price: 8500,
                category: "sale",
                imageUrl: null,
                userId: 1,
                user: {
                    id: 1,
                    username: "ivan_petrenko",
                    email: "ivan@example.com",
                    name: "Іван",
                },
            },
        ] as never);

        const response = await request(app).get("/announcements");

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data).toHaveLength(1);
        expect(response.body.pagination.total).toBe(1);
    });
});
