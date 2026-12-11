import express from "express";
import type { NextFunction, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import swaggerUi from "swagger-ui-express";
import cookieParser from "cookie-parser";

import logger from "./src/logger.ts";
import { generateOpenApiDocument } from "./src/openapi.ts";
import authRoutes from "./src/routes/auth.routes.ts";
import announcementsRoutes from "./src/routes/announcements.routes.ts";

const app = express();

// CORS - ALLOWED_ORIGINS only
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            const corsError: any = new Error("Not allowed by CORS");
            corsError.status = 403;
            return callback(corsError);
        },
        credentials: true,
    }),
);

// Secure HTTP-Headers
app.use(helmet());

// HTTP-logging with pino-http
app.use(pinoHttp({ logger }));

// Body and cookie parsers
app.use(express.json());
app.use(cookieParser());

// API Docs with Swagger
const openApiDocument = generateOpenApiDocument();
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));

// Routes
app.use("/auth", authRoutes);
app.use("/announcements", announcementsRoutes);

// 404 Not Found handler - must be after all routes
app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: "Not found" });
});

// Error handling middleware
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    logger.error({ err }, "Request error");

    if (err.type === "entity.parse.failed") {
        return res.status(400).json({
            error: "Validation failed",
            details: {
                body: ["Invalid JSON format in request body"],
            },
        });
    }

    if (err.status && err.status >= 400 && err.status < 500) {
        return res.status(err.status).json({ error: err.message });
    }

    if (err.code === "P2025") {
        return res.status(404).json({ error: "Resource not found" });
    }

    if (err.code === "P2002") {
        return res.status(409).json({ error: "Unique constraint violation" });
    }

    if (err.code === "P2003") {
        return res.status(400).json({ error: "Foreign key constraint failed" });
    }

    res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 3000;

if (process.env.NODE_ENV !== "test") {
    app.listen(PORT, () => {
        logger.info(
            `Server is running on port ${PORT}: http://localhost:${PORT}/api-docs`,
        );
    });
}

export default app;
