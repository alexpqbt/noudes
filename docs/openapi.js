import { readFileSync } from "fs";
import allowedMimeTypes from "../utilities/allowedMimeTypes.js";
import { FIELD_NAME, limits } from "../configs/multerConfig.js";
import { ID_LENGTH, MAX_AGE_MS } from "../configs/storage.js";
import { RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS } from "../configs/rateLimit.js";

const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf-8"));

const MB = 1024 * 1024;

const errorResponse = (description) => ({
  description,
  content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
});

const rateLimited = errorResponse(
  `Rate limit exceeded (${RATE_LIMIT_MAX} requests per ${RATE_LIMIT_WINDOW_MS / 60000} minutes)`,
);

export default {
  openapi: "3.0.3",
  info: {
    title: "Noudes",
    version,
    description: [
      "Temporary file upload server.",
      "",
      `- Up to ${limits.files} files per upload, ${limits.fileSize / MB} MB each`,
      `- Uploads expire after ${MAX_AGE_MS / 3600000} hours`,
      `- \`/file\` routes are limited to ${RATE_LIMIT_MAX} requests per ${RATE_LIMIT_WINDOW_MS / 60000} minutes`,
      "- File types are checked by content (magic bytes), not only by the declared type",
    ].join("\n"),
  },
  tags: [
    { name: "Files", description: "Upload, list, and download files" },
    { name: "Meta", description: "Service status" },
  ],
  paths: {
    "/": {
      get: {
        tags: ["Meta"],
        summary: "Service status and endpoint list",
        responses: {
          200: {
            description: "Service is running",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Status" } } },
          },
        },
      },
    },
    "/file": {
      post: {
        tags: ["Files"],
        summary: "Upload files",
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: [FIELD_NAME],
                properties: {
                  [FIELD_NAME]: {
                    type: "array",
                    maxItems: limits.files,
                    items: { type: "string", format: "binary" },
                  },
                },
              },
              encoding: { [FIELD_NAME]: { contentType: allowedMimeTypes.join(", ") } },
            },
          },
        },
        responses: {
          201: {
            description: "Upload created",
            content: { "application/json": { schema: { $ref: "#/components/schemas/UploadCreated" } } },
          },
          400: errorResponse("No files, disallowed file type, or size/count limit exceeded"),
          429: rateLimited,
        },
      },
    },
    "/file/{id}": {
      get: {
        tags: ["Files"],
        summary: "List the files in an upload",
        parameters: [{ $ref: "#/components/parameters/id" }],
        responses: {
          200: {
            description: "Files in the upload",
            content: { "application/json": { schema: { $ref: "#/components/schemas/UploadListing" } } },
          },
          400: errorResponse("Invalid id"),
          404: errorResponse("Upload not found or expired"),
          429: rateLimited,
        },
      },
    },
    "/file/{id}/{filename}/download": {
      get: {
        tags: ["Files"],
        summary: "Download a file",
        parameters: [
          { $ref: "#/components/parameters/id" },
          { $ref: "#/components/parameters/filename" },
        ],
        responses: {
          200: {
            description: "The file, sent as an attachment with an extension matching its content",
            content: { "application/octet-stream": { schema: { type: "string", format: "binary" } } },
          },
          400: errorResponse("Invalid id or filename"),
          404: errorResponse("File not found or expired"),
          429: rateLimited,
        },
      },
    },
  },
  components: {
    parameters: {
      id: {
        name: "id",
        in: "path",
        required: true,
        description: "Upload id returned by `POST /file`",
        schema: { type: "string", pattern: `^[A-Za-z0-9]{${ID_LENGTH}}$` },
      },
      filename: {
        name: "filename",
        in: "path",
        required: true,
        description: "Stored filename from `GET /file/{id}`",
        schema: { type: "string", pattern: "^[0-9a-fA-F]{32}$" },
      },
    },
    schemas: {
      Error: {
        type: "object",
        required: ["error"],
        properties: {
          error: { type: "string" },
          stack: { type: "string", description: "Only when NODE_ENV=development" },
        },
      },
      Status: {
        type: "object",
        properties: {
          status: { type: "string", example: "ok" },
          endpoints: { type: "object", additionalProperties: { type: "string" } },
        },
      },
      UploadCreated: {
        type: "object",
        properties: {
          id: { type: "string", example: "AbC12" },
          url: { type: "string", example: "/file/AbC12" },
          files: {
            type: "array",
            items: { type: "string", example: "0ceb43644ae57c2fc1522b6dab8e8514" },
          },
        },
      },
      UploadListing: {
        type: "object",
        properties: {
          id: { type: "string", example: "AbC12" },
          files: {
            type: "array",
            items: {
              type: "object",
              properties: {
                filename: { type: "string", example: "0ceb43644ae57c2fc1522b6dab8e8514" },
                download: {
                  type: "string",
                  example: "/file/AbC12/0ceb43644ae57c2fc1522b6dab8e8514/download",
                },
              },
            },
          },
        },
      },
    },
  },
};
