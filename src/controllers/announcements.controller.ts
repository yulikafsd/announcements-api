import type { Request, Response, NextFunction } from "express";
import prisma from "../../prisma/client.ts";
import type { Prisma } from "../../generated/prisma/client.ts";

// Shared user selection to avoid exposing password hashes
const userSelect = {
    id: true,
    username: true,
    name: true,
};

// GET /announcements (public, with pagination, category filter, and search)
export const getAll = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const category = req.query.category as string | undefined;
        const search = req.query.search as string | undefined;

        const skip = (page - 1) * limit;

        // Build dynamic filter conditions
        const where: Prisma.AnnouncementWhereInput = {};

        if (category) {
            where.category = category;
        }

        if (search) {
            where.OR = [
                { title: { contains: search, mode: "insensitive" } },
                { description: { contains: search, mode: "insensitive" } },
            ];
        }

        // Fetch total count and paginated items
        const total = await prisma.announcement.count({ where });
        const data = await prisma.announcement.findMany({
            where,
            skip,
            take: limit,
            orderBy: { createdAt: "desc" },
            include: {
                user: { select: userSelect },
            },
        });

        return res.status(200).json({
            data,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        next(error);
    }
};

// GET /announcements/:id (public)
export const getById = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const id = Number(req.params.id);

        const announcement = await prisma.announcement.findUnique({
            where: { id },
            include: {
                user: { select: userSelect },
            },
        });

        if (!announcement) {
            return res.status(404).json({ error: "Announcement not found" });
        }

        return res.status(200).json(announcement);
    } catch (error) {
        next(error);
    }
};

// POST /announcements (protected)
export const create = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const userId = req.user?.sub;

        if (!userId) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        const { title, description, price, category } = req.body;

        const announcement = await prisma.announcement.create({
            data: {
                title,
                description,
                price,
                category,
                userId,
            },
            include: {
                user: { select: userSelect },
            },
        });

        return res.status(201).json(announcement);
    } catch (error) {
        next(error);
    }
};

// PATCH /announcements/:id (protected + ownership check)
export const update = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const userId = req.user?.sub;

        if (!userId) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        const id = Number(req.params.id);

        // Check if announcement exists
        const existingAnnouncement = await prisma.announcement.findUnique({
            where: { id },
        });

        if (!existingAnnouncement) {
            return res.status(404).json({ error: "Announcement not found" });
        }

        // Verify ownership
        if (existingAnnouncement.userId !== userId) {
            return res.status(403).json({
                error: "Forbidden: you can only edit your own announcements",
            });
        }

        const updatedAnnouncement = await prisma.announcement.update({
            where: { id },
            data: req.body,
            include: {
                user: { select: userSelect },
            },
        });

        return res.status(200).json(updatedAnnouncement);
    } catch (error) {
        next(error);
    }
};

// DELETE /announcements/:id (protected + ownership check)
export const remove = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const userId = req.user?.sub;

        if (!userId) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        const id = Number(req.params.id);

        // Check if announcement exists
        const existingAnnouncement = await prisma.announcement.findUnique({
            where: { id },
        });

        if (!existingAnnouncement) {
            return res.status(404).json({ error: "Announcement not found" });
        }

        // Verify ownership
        if (existingAnnouncement.userId !== userId) {
            return res.status(403).json({
                error: "Forbidden: you can only delete your own announcements",
            });
        }

        await prisma.announcement.delete({
            where: { id },
        });

        return res.status(204).end();
    } catch (error) {
        next(error);
    }
};
