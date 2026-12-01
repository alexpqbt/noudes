# Noudes – Temporary File Upload Server

A Node.js + Express backend service for uploading, storing, and sharing files with automatic expiration.

## Features
- Upload files to server storage
- Download files via generated shareable links
- Automatic time-based expiration and cleanup
- File type validation via magic byte inspection (not solely HTTP headers), directory traversal prevention, and rate limiting

## Tech Stack
- Node.js
- Express.js

## How to run
1. Install dependencies:
   `pnpm install`

2. Start the server:
   `pnpm start`
   or
   `pnpm dev` (auto-restarts on changes, with debug logging and stack traces in error responses)

3. Server runs on default port `3000` (set `PORT` to change it)

## API
All responses are JSON. Interactive documentation is available at `/docs`, and the OpenAPI spec at `/openapi.json`.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Status and list of endpoints |
| `GET` | `/docs` | Interactive API documentation (Swagger UI) |
| `GET` | `/openapi.json` | OpenAPI 3 spec |
| `POST` | `/file` | Upload files (multipart field `uploaded_file`), returns the upload `id` and `url` |
| `GET` | `/file/:id` | List the files in an upload, with a download link for each |
| `GET` | `/file/:id/:filename/download` | Download a file |

Example (in PowerShell, use `curl.exe`):
```
curl -F "uploaded_file=@photo.png" http://localhost:3000/file
```

### Limits
- Up to 10 files per upload, 25 MB each
- Allowed types: PDF, DOC/DOCX, PPT/PPTX, TXT, JPEG, PNG, MP3, MP4 (see `utilities/allowedMimeTypes.js`)
- Uploads expire after 24 hours
- 50 requests per 5 minutes on `/file` routes

## Tests
`pnpm test`

## Notes
This project focuses on backend file handling, lifecycle management, and basic security validation.
