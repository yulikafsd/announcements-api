import multer from "multer";
import type { Request } from "express";

const fileFilter = (
    _req: Request,
    file: Express.Multer.File,
    callback: multer.FileFilterCallback,
) => {
    if (file.mimetype.startsWith("image/")) {
        callback(null, true);
    } else {
        const error: any = new Error("Only image files are allowed");
        error.status = 400;
        callback(error);
    }
};

export const upload = multer({
    dest: "uploads/",
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
    },
});
