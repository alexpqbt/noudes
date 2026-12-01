import fs from "fs/promises";
import path from "path";
import { fileTypeFromFile } from "file-type";
import allowedMimeTypes from "./allowedMimeTypes.js";
import randomCharacters from "./randomCharacters.js";
import { UPLOADS_DIR, META_FILE, ID_LENGTH, MAX_AGE_MS } from "../configs/storage.js";

// Content types with no magic bytes; the only case where the declared type is trusted.
const UNDETECTABLE_TYPES = ["text/plain"];

export const uploadPath = (id, filename = "") => path.join(UPLOADS_DIR, id, filename);

/** Creates a new, unused upload directory and returns its id. */
export async function createUploadDirectory() {
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  for (;;) {
    const id = randomCharacters(ID_LENGTH);
    try {
      await fs.mkdir(uploadPath(id));
      return id;
    } catch (err) {
      if (err.code !== "EEXIST") throw err;
    }
  }
}

export async function writeMeta(id) {
  await fs.writeFile(uploadPath(id, META_FILE), JSON.stringify({ createdAt: Date.now() }));
}

export async function getFilenames(id) {
  try {
    const files = await fs.readdir(uploadPath(id));
    return files.filter((file) => file !== META_FILE);
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

export async function removeUpload(id) {
  await fs.rm(uploadPath(id), { recursive: true, force: true });
}

/** Returns the detected MIME type, or undefined if it is not allowed. */
export async function detectMimeType(filePath, declaredMime) {
  const detected = await fileTypeFromFile(filePath);
  if (detected) return detected;
  if (UNDETECTABLE_TYPES.includes(declaredMime)) return { mime: declaredMime, ext: "txt" };
  return undefined;
}

export async function validateUploadedFiles(files) {
  for (const file of files) {
    const type = await detectMimeType(file.path, file.mimetype);
    if (!type || !allowedMimeTypes.includes(type.mime)) {
      return `Rejected file: ${file.originalname} (detected: ${type?.mime ?? "unknown"})`;
    }
  }
  return null;
}

async function getCreatedAt(id) {
  try {
    const meta = JSON.parse(await fs.readFile(uploadPath(id, META_FILE), "utf-8"));
    return meta.createdAt;
  } catch {
    // no readable meta (e.g. interrupted upload): fall back to directory mtime
    return (await fs.stat(uploadPath(id))).mtimeMs;
  }
}

export async function deleteExpiredUploads() {
  let ids;
  try {
    ids = await fs.readdir(UPLOADS_DIR);
  } catch (err) {
    if (err.code === "ENOENT") return;
    throw err;
  }

  for (const id of ids) {
    try {
      if (Date.now() - (await getCreatedAt(id)) > MAX_AGE_MS) {
        await removeUpload(id);
        console.log(`Deleted expired folder: ${id}`);
      }
    } catch (err) {
      console.error(`Cleanup failed for ${id}:`, err);
    }
  }
}
