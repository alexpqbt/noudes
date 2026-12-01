import multer from "multer";
import path from "path";
import allowedMimeTypes from "../utilities/allowedMimeTypes.js";
import { UPLOADS_DIR } from "./storage.js";

const storage = multer.diskStorage({
  // the route assigns req.uploadId and creates the directory before multer runs
  destination: (req, file, cb) => cb(null, path.join(UPLOADS_DIR, req.uploadId)),
});

const fileFilter = (req, file, cb) => {
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file type. Only images, videos, and documents are allowed."));
  }
};

export const limits = {
  fileSize: 25 * 1024 * 1024,
  files: 10,
};

export const FIELD_NAME = "uploaded_file";

export default multer({ storage, fileFilter, limits }).array(FIELD_NAME);
