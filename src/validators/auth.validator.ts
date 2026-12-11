import { z } from "zod";
import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";

// Extend Zod with .openapi() for Swagger-docs generation
extendZodWithOpenApi(z);

// POST /auth/register
export const RegisterSchema = z
    .object({
        username: z
            .string()
            .min(3, "Username must be at least 3 characters")
            .max(30, "Username must be at most 30 characters")
            .openapi({ example: "mykola_petrenko" }),
        email: z
            .email("Invalid email format")
            .openapi({ example: "mykola@example.com" }),
        password: z
            .string()
            .min(6, "Password must be at least 6 characters")
            .openapi({ example: "Password123" }),
        name: z
            .string()
            .min(2, "Name must be at least 2 characters")
            .openapi({ example: "Микола" }),
    })
    .openapi("RegisterInput");

// POST /auth/login
export const LoginSchema = z
    .object({
        username: z
            .string()
            .min(1, "Username is required")
            .openapi({ example: "mykola_petrenko" }),
        password: z
            .string()
            .min(1, "Password is required")
            .openapi({ example: "Password123" }),
    })
    .openapi("LoginInput");

// POST /auth/refresh
export const RefreshSchema = z
    .object({
        refreshToken: z
            .string()
            .min(1, "Refresh token is required")
            .openapi({ example: "eyJhbGciOiJIUzI1NiIsInR5..." }),
    })
    .openapi("RefreshInput");
