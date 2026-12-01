import { test, expect } from "vitest";
import request from "supertest";
import app from "../app.js";

test("serves the OpenAPI spec", async () => {
  const response = await request(app).get("/openapi.json");
  expect(response.status).toBe(200);
  expect(response.body.openapi).toMatch(/^3\./);
  expect(Object.keys(response.body.paths)).toEqual([
    "/",
    "/file",
    "/file/{id}",
    "/file/{id}/{filename}/download",
  ]);
});

test("serves the interactive docs page", async () => {
  const response = await request(app).get("/docs/");
  expect(response.status).toBe(200);
  expect(response.headers["content-type"]).toMatch(/text\/html/);
});
