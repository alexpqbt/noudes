import express from "express";
import createError from "http-errors";
import { MulterError } from "multer";
import { param, validationResult } from "express-validator";
import { promisify } from "util";
import upload from "../configs/multerConfig.js";
import { ID_LENGTH } from "../configs/storage.js";
import {
  createUploadDirectory,
  detectMimeType,
  getFilenames,
  removeUpload,
  uploadPath,
  validateUploadedFiles,
  writeMeta,
} from "../utilities/filesystem.js";

const router = express.Router();
const uploadAsync = promisify(upload);

// Express 4 does not catch rejected promises from async handlers.
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const rejectInvalidParams = (req, res, next) => {
  if (!validationResult(req).isEmpty()) {
    return next(createError(400, "Invalid URL."));
  }
  next();
};

const validateId = param("id").isAlphanumeric().isLength({ min: ID_LENGTH, max: ID_LENGTH });
// multer's default disk storage names files with 32 hex characters
const validateFilename = param("filename").isHexadecimal().isLength({ min: 32, max: 32 });

router.post("/", asyncHandler(async (req, res) => {
  req.uploadId = await createUploadDirectory();

  try {
    await uploadAsync(req, res);

    if (!req.files?.length) {
      throw new Error("Upload at least one file.");
    }

    const validationError = await validateUploadedFiles(req.files);
    if (validationError) {
      throw new Error(validationError);
    }

    await writeMeta(req.uploadId);
  } catch (err) {
    await removeUpload(req.uploadId);
    const message = err instanceof MulterError ? `Upload Error: ${err.message}` : err.message;
    return res.status(400).json({ error: message });
  }

  res.status(201).json({
    id: req.uploadId,
    url: `/file/${req.uploadId}`,
    files: req.files.map((file) => file.filename),
  });
}));

router.get("/:id", validateId, rejectInvalidParams, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const files = await getFilenames(id);

  if (!files.length) {
    throw createError(404, "Not found.");
  }

  res.json({
    id,
    files: files.map((filename) => ({
      filename,
      download: `/file/${id}/${filename}/download`,
    })),
  });
}));

router.get(
  "/:id/:filename/download",
  validateId,
  validateFilename,
  rejectInvalidParams,
  asyncHandler(async (req, res) => {
    const { id, filename } = req.params;
    const file = uploadPath(id, filename);

    let type;
    try {
      // stored files passed validation, so an undetectable one is plain text
      type = await detectMimeType(file, "text/plain");
    } catch (err) {
      if (err.code === "ENOENT") throw createError(404, "Not found.");
      throw err;
    }

    res.download(file, `${filename}.${type.ext}`);
  }),
);

export default router;
