import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("GET /api/media/[key]", () => {
  it("returns 400 on path traversal key (../secret)", async () => {
    const req = new Request("http://localhost:3000/api/media/../secret");
    const res = await GET(req, { params: Promise.resolve({ key: "../secret" }) });
    expect(res.status).toBe(400);
  });

  it("returns 400 on backslash traversal key", async () => {
    const req = new Request("http://localhost:3000/api/media/..%5Csecret");
    const res = await GET(req, {
      params: Promise.resolve({ key: "..\\secret.webp" }),
    });
    expect(res.status).toBe(400);
  });

  it("returns 404 when valid media key does not exist", async () => {
    const req = new Request(
      "http://localhost:3000/api/media/nonexistent-asset-12345.webp",
    );
    const res = await GET(req, {
      params: Promise.resolve({ key: "nonexistent-asset-12345.webp" }),
    });
    expect(res.status).toBe(404);
  });
});
