import { test, expect, afterAll } from "vitest";
import generateFile from "./helpers/generateFile.js";
import request from "supertest";
import app from "../app.js";
import allowedMimeTypes from "../utilities/allowedMimeTypes.js";
import { removeUpload } from "../utilities/filesystem.js";

const createdIds = [];

afterAll(async () => {
  await Promise.all(createdIds.map(removeUpload));
});

async function upload(buffer, filename, contentType) {
  const response = await request(app)
    .post("/file")
    .attach("uploaded_file", buffer, { filename, contentType });
  if (response.body.id) createdIds.push(response.body.id);
  return response;
}

test.each(allowedMimeTypes)("upload, list and download %s", async (mimeType) => {
  const { buffer, filename } = await generateFile(mimeType);

  const response = await upload(buffer, filename, mimeType);
  expect(response.status).toBe(201);
  expect(response.body.url).toMatch(/^\/file\/[A-Za-z0-9]{5}$/);

  const listing = await request(app).get(response.body.url);
  expect(listing.status).toBe(200);
  expect(listing.body.files).toHaveLength(1);

  const download = await request(app).get(listing.body.files[0].download);
  expect(download.status).toBe(200);
  expect(download.headers["content-disposition"]).toMatch(/^attachment/);
});

test("rejects content that does not match the declared type", async () => {
  const response = await upload(Buffer.from("not an image"), "fake.png", "image/png");
  expect(response.status).toBe(400);
  expect(response.body.error).toMatch(/^Rejected file/);
});

test("rejects a request with no files", async () => {
  const response = await request(app).post("/file");
  expect(response.status).toBe(400);
  expect(response.body.error).toBe("Upload at least one file.");
});

test.each([
  ["/file/abc", 400],
  ["/file/ZZZZZ", 404],
  ["/file/ZZZZZ/meta.json/download", 400],
  [`/file/ZZZZZ/${"0".repeat(32)}/download`, 404],
])("GET %s returns %i", async (url, status) => {
  const response = await request(app).get(url);
  expect(response.status).toBe(status);
  expect(response.body.error).toBeTypeOf("string");
});
