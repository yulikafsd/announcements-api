import { z } from "zod";
import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";

// Extend Zod with .openapi() for Swagger-docs generation
extendZodWithOpenApi(z);

// :id parameter
export const AnnouncementIdParamSchema = z.object({
    id: z.coerce
        .number({ message: "Announcement ID must be a number" })
        .int("Announcement ID must be an integer")
        .positive("Announcement ID must be a positive number")
        .openapi({ example: 1 }),
});

// GET /announcements
export const AnnouncementQuerySchema = z.object({
    page: z.coerce.number().int().positive().default(1).openapi({ example: 1 }),
    perPage: z.coerce
        .number()
        .int()
        .positive()
        .max(100)
        .default(10)
        .openapi({ example: 10 }),
    category: z.string().optional().openapi({ example: "sale" }),
    search: z.string().min(1).optional().openapi({ example: "велосипед" }),
    sort: z.enum(["newest", "oldest"]).default("newest").openapi({
        example: "newest",
    }),
});

// POST /announcements
export const CreateAnnouncementSchema = z
    .object({
        title: z
            .string()
            .min(5, "Title must be at least 5 characters")
            .max(50, "Title must be at most 50 characters")
            .openapi({ example: "Продам велосипед" }),
        description: z
            .string()
            .min(10, "Description must be at least 10 characters")
            .max(2000, "Description must be at most 2000 characters")
            .openapi({
                example:
                    "Trek у відмінному стані, розмір рами L, колеса 29 дюймів",
            }),
        price: z.coerce
            .number({ message: "Price must be a number" })
            .positive("Price must be greater than 0")
            .openapi({ example: 8500 }),
        category: z
            .enum(["sale", "service", "job", "other"], {
                message: "Category must be one of: sale, service, job, other",
            })
            .openapi({ example: "sale" }),
        image: z.string().optional().openapi({
            type: "string",
            format: "binary",
            description: "Optional announcement image file",
        }),
    })
    .openapi("CreateAnnouncementInput");

// PATCH /announcements/:id
export const UpdateAnnouncementSchema =
    CreateAnnouncementSchema.partial().openapi("UpdateAnnouncementInput");
