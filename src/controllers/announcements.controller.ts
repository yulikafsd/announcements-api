import type { Request, Response, NextFunction } from "express";
import prisma from "../../prisma/client.ts";
import type { Prisma } from "../../generated/prisma/client.ts";
import logger from "../logger.ts";

// Shared user selection to avoid exposing password hashes
const userSelect = {
    id: true,
    username: true,
    email: true,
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
        const perPage = Number(req.query.perPage) || 10;
        const category = req.query.category as string | undefined;
        const search = req.query.search as string | undefined;
        const sort = (req.query.sort as "newest" | "oldest") || "newest";

        const skip = (page - 1) * perPage;

        // Build dynamic filter conditions
        const where: Prisma.AnnouncementWhereInput = {};

        if (category && category.trim() !== "") {
            where.category = category;
        }

        if (search && search.trim() !== "") {
            where.title = {
                contains: search.trim(),
                mode: "insensitive",
            };
        }

        // Fetch total count and paginated items
        const total = await prisma.announcement.count({ where });
        const data = await prisma.announcement.findMany({
            where,
            skip,
            take: perPage,
            orderBy: { createdAt: sort === "oldest" ? "asc" : "desc" },
            include: {
                user: { select: userSelect },
            },
        });

        return res.status(200).json({
            data,
            pagination: {
                page,
                perPage,
                total,
                totalPages: Math.ceil(total / perPage),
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
            logger.warn({ announcementId: id }, "Announcement not found");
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
            logger.warn("Create announcement failed: unauthorized request");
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

        logger.info(
            { announcementId: announcement.id, userId },
            "Announcement created",
        );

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
            logger.warn("Update announcement failed: unauthorized request");
            return res.status(401).json({ error: "Unauthorized" });
        }

        const id = Number(req.params.id);

        // Check if announcement exists
        const existingAnnouncement = await prisma.announcement.findUnique({
            where: { id },
        });

        if (!existingAnnouncement) {
            logger.warn(
                { announcementId: id, userId },
                "Update failed: announcement not found",
            );
            return res.status(404).json({ error: "Announcement not found" });
        }

        // Verify ownership
        if (existingAnnouncement.userId !== userId) {
            logger.warn(
                {
                    announcementId: id,
                    userId,
                    ownerId: existingAnnouncement.userId,
                },
                "Update forbidden: user is not the owner",
            );
            return res.status(403).json({ error: "Access denied" });
        }

        const updatedAnnouncement = await prisma.announcement.update({
            where: { id },
            data: req.body,
            include: {
                user: { select: userSelect },
            },
        });

        logger.info({ announcementId: id, userId }, "Announcement updated");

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
            logger.warn("Delete announcement failed: unauthorized request");
            return res.status(401).json({ error: "Unauthorized" });
        }

        const id = Number(req.params.id);

        // Check if announcement exists
        const existingAnnouncement = await prisma.announcement.findUnique({
            where: { id },
        });

        if (!existingAnnouncement) {
            logger.warn(
                { announcementId: id, userId },
                "Delete failed: announcement not found",
            );
            return res.status(404).json({ error: "Announcement not found" });
        }

        // Verify ownership
        if (existingAnnouncement.userId !== userId) {
            logger.warn(
                {
                    announcementId: id,
                    userId,
                    ownerId: existingAnnouncement.userId,
                },
                "Delete forbidden: user is not the owner",
            );
            return res.status(403).json({ error: "Access denied" });
        }

        await prisma.announcement.delete({
            where: { id },
        });

        logger.info({ announcementId: id, userId }, "Announcement deleted");

        return res.status(204).end();
    } catch (error) {
        next(error);
    }
};
