import {
    extendZodWithOpenApi,
    OpenApiGeneratorV3,
    OpenAPIRegistry,
} from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import {
    LoginSchema,
    RefreshSchema,
    RegisterSchema,
} from "./validators/auth.validator.ts";
import {
    AnnouncementIdParamSchema,
    AnnouncementQuerySchema,
    CreateAnnouncementSchema,
    UpdateAnnouncementSchema,
} from "./validators/announcements.validator.ts";

extendZodWithOpenApi(z);

export const registry = new OpenAPIRegistry();

registry.registerComponent("securitySchemes", "bearerAuth", {
    type: "http",
    scheme: "bearer",
    bearerFormat: "JWT",
});

const ErrorResponseSchema = registry.register(
    "ErrorResponse",
    z.object({
        error: z.string(),
        details: z.any().optional(),
    }),
);

const UserPublicSchema = registry.register(
    "UserPublic",
    z.object({
        id: z.number(),
        username: z.string(),
        email: z.string(),
        name: z.string(),
    }),
);

const UserProfileSchema = registry.register(
    "UserProfile",
    z.object({
        id: z.number(),
        username: z.string(),
        email: z.string(),
        name: z.string(),
        createdAt: z.string().optional(),
    }),
);

const AuthResponseSchema = registry.register(
    "AuthResponse",
    z.object({
        user: UserProfileSchema,
        accessToken: z.string(),
        refreshToken: z.string(),
    }),
);

const TokenPairSchema = registry.register(
    "TokenPair",
    z.object({
        accessToken: z.string(),
        refreshToken: z.string(),
    }),
);

const AnnouncementResponseSchema = registry.register(
    "Announcement",
    z.object({
        id: z.number(),
        title: z.string(),
        description: z.string(),
        price: z.number(),
        category: z.string(),
        imageUrl: z.string().nullable().optional(),
        createdAt: z.string(),
        updatedAt: z.string(),
        userId: z.number(),
        user: UserPublicSchema,
    }),
);

const PaginatedAnnouncementsSchema = registry.register(
    "PaginatedAnnouncements",
    z.object({
        data: z.array(AnnouncementResponseSchema),
        pagination: z.object({
            page: z.number(),
            limit: z.number(),
            total: z.number(),
            perPage: z.number(),
            totalPages: z.number().optional(),
        }),
    }),
);

registry.registerPath({
    method: "post",
    path: "/auth/register",
    tags: ["Auth"],
    summary: "Register a new user",
    request: {
        body: {
            content: {
                "application/json": { schema: RegisterSchema },
            },
        },
    },
    responses: {
        201: {
            description: "User successfully registered",
            content: { "application/json": { schema: AuthResponseSchema } },
        },
        400: {
            description: "Validation failed",
            content: { "application/json": { schema: ErrorResponseSchema } },
        },
        409: {
            description: "Username or email already taken",
            content: { "application/json": { schema: ErrorResponseSchema } },
        },
    },
});

registry.registerPath({
    method: "post",
    path: "/auth/login",
    tags: ["Auth"],
    summary: "Login with username and password",
    request: {
        body: {
            content: {
                "application/json": { schema: LoginSchema },
            },
        },
    },
    responses: {
        200: {
            description: "Successful login",
            content: { "application/json": { schema: AuthResponseSchema } },
        },
        400: {
            description: "Validation failed",
            content: { "application/json": { schema: ErrorResponseSchema } },
        },
        401: {
            description: "Invalid credentials",
            content: { "application/json": { schema: ErrorResponseSchema } },
        },
    },
});

registry.registerPath({
    method: "post",
    path: "/auth/refresh",
    tags: ["Auth"],
    summary: "Refresh access and refresh tokens",
    request: {
        body: {
            content: {
                "application/json": { schema: RefreshSchema },
            },
        },
    },
    responses: {
        200: {
            description: "New token pair issued",
            content: { "application/json": { schema: TokenPairSchema } },
        },
        401: {
            description: "Invalid or expired refresh token",
            content: { "application/json": { schema: ErrorResponseSchema } },
        },
    },
});

registry.registerPath({
    method: "post",
    path: "/auth/logout",
    tags: ["Auth"],
    summary: "Logout current user and revoke refresh tokens",
    security: [{ bearerAuth: [] }],
    responses: {
        204: { description: "Successfully logged out" },
        401: {
            description: "Unauthorized",
            content: { "application/json": { schema: ErrorResponseSchema } },
        },
    },
});

registry.registerPath({
    method: "get",
    path: "/auth/me",
    tags: ["Auth"],
    summary: "Get current authenticated user profile",
    security: [{ bearerAuth: [] }],
    responses: {
        200: {
            description: "Current user profile",
            content: { "application/json": { schema: UserProfileSchema } },
        },
        401: {
            description: "Unauthorized",
            content: { "application/json": { schema: ErrorResponseSchema } },
        },
    },
});

registry.registerPath({
    method: "get",
    path: "/announcements",
    tags: ["Announcements"],
    summary: "Get paginated list of announcements",
    request: {
        query: AnnouncementQuerySchema,
    },
    responses: {
        200: {
            description: "Paginated announcements list",
            content: {
                "application/json": { schema: PaginatedAnnouncementsSchema },
            },
        },
        400: {
            description: "Invalid query parameters",
            content: { "application/json": { schema: ErrorResponseSchema } },
        },
    },
});

registry.registerPath({
    method: "get",
    path: "/announcements/{id}",
    tags: ["Announcements"],
    summary: "Get announcement by ID",
    request: {
        params: AnnouncementIdParamSchema,
    },
    responses: {
        200: {
            description: "Announcement details",
            content: {
                "application/json": { schema: AnnouncementResponseSchema },
            },
        },
        400: {
            description: "Invalid ID format",
            content: { "application/json": { schema: ErrorResponseSchema } },
        },
        404: {
            description: "Announcement not found",
            content: { "application/json": { schema: ErrorResponseSchema } },
        },
    },
});

registry.registerPath({
    method: "post",
    path: "/announcements",
    tags: ["Announcements"],
    summary: "Create a new announcement with optional image",
    security: [{ bearerAuth: [] }],
    request: {
        body: {
            content: {
                "multipart/form-data": {
                    schema: CreateAnnouncementSchema,
                },
            },
        },
    },
    responses: {
        201: {
            description: "Announcement created",
            content: {
                "application/json": { schema: AnnouncementResponseSchema },
            },
        },
        400: {
            description: "Validation failed",
            content: { "application/json": { schema: ErrorResponseSchema } },
        },
        401: {
            description: "Unauthorized",
            content: { "application/json": { schema: ErrorResponseSchema } },
        },
    },
});

registry.registerPath({
    method: "patch",
    path: "/announcements/{id}",
    tags: ["Announcements"],
    summary: "Update an existing announcement (owner only) with optional image",
    security: [{ bearerAuth: [] }],
    request: {
        params: AnnouncementIdParamSchema,
        body: {
            content: {
                "multipart/form-data": {
                    schema: UpdateAnnouncementSchema,
                },
            },
        },
    },
    responses: {
        200: {
            description: "Announcement updated",
            content: {
                "application/json": { schema: AnnouncementResponseSchema },
            },
        },
        400: {
            description: "Validation failed",
            content: { "application/json": { schema: ErrorResponseSchema } },
        },
        401: {
            description: "Unauthorized",
            content: { "application/json": { schema: ErrorResponseSchema } },
        },
        403: {
            description: "Forbidden: not the owner",
            content: { "application/json": { schema: ErrorResponseSchema } },
        },
        404: {
            description: "Announcement not found",
            content: { "application/json": { schema: ErrorResponseSchema } },
        },
    },
});

registry.registerPath({
    method: "delete",
    path: "/announcements/{id}",
    tags: ["Announcements"],
    summary: "Delete an announcement (owner only)",
    security: [{ bearerAuth: [] }],
    request: {
        params: AnnouncementIdParamSchema,
    },
    responses: {
        204: { description: "Announcement deleted" },
        401: {
            description: "Unauthorized",
            content: { "application/json": { schema: ErrorResponseSchema } },
        },
        403: {
            description: "Forbidden: not the owner",
            content: { "application/json": { schema: ErrorResponseSchema } },
        },
        404: {
            description: "Announcement not found",
            content: { "application/json": { schema: ErrorResponseSchema } },
        },
    },
});

export function generateOpenApiDocument() {
    const generator = new OpenApiGeneratorV3(registry.definitions);

    return generator.generateDocument({
        openapi: "3.0.0",
        info: {
            title: "Announcements Board API",
            version: "1.0.0",
            description:
                "REST API for announcement board with JWT authentication",
        },
        servers: [{ url: "http://localhost:3000" }],
    });
}
