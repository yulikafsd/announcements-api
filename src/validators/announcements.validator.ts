import { z } from "zod";
import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";

// Extend Zod with .openapi() for Swagger-docs generation
extendZodWithOpenApi(z);

// :id parameter
export const AnnouncementIdParamSchema = z.object({
    id: z.coerce
        .number({ message: "Announcement ID must be a number" })
        .int("Announcement ID must be an integer")
        .positive("Announcement ID must be a positive number"),
});

// GET /announcements
export const AnnouncementQuerySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    perPage: z.coerce.number().int().positive().max(100).default(10),
    category: z.string().min(1).optional(),
    search: z.string().min(1).optional(),
    sort: z.enum(["newest", "oldest"]).default("newest"),
});

// POST /announcements
export const CreateAnnouncementSchema = z
    .object({
        title: z
            .string()
            .min(3, "Title must be at least 3 characters")
            .max(100, "Title must be at most 100 characters"),
        description: z
            .string()
            .min(10, "Description must be at least 10 characters")
            .max(2000, "Description must be at most 2000 characters"),
        price: z
            .number({ message: "Price must be a number" })
            .nonnegative("Price cannot be negative"),
        category: z
            .string()
            .min(2, "Category must be at least 2 characters")
            .max(50, "Category must be at most 50 characters"),
    })
    .openapi("CreateAnnouncementInput");

// PATCH /announcements/:id
export const UpdateAnnouncementSchema = CreateAnnouncementSchema.partial()
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field must be provided for update",
    })
    .openapi("UpdateAnnouncementInput");
