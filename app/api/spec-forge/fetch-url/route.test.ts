import { describe, it, expect, vi, beforeEach } from "vitest";
import { POST } from "./route";

const mockFetch = vi.hoisted(() => vi.fn());
vi.stubGlobal("fetch", mockFetch);

function makeRequest(body: unknown) {
  return new Request("http://localhost/api/spec-forge/fetch-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/spec-forge/fetch-url", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it("returns 200 with page text for a valid URL", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      text: async () => "<html><body><p>Hello World</p></body></html>",
    });

    const req = makeRequest({ url: "https://example.com" });
    const res = await POST(req);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty("text");
    expect(typeof body.text).toBe("string");
    expect(body.text.length).toBeGreaterThan(0);
  });

  it("strips HTML tags and returns plain text", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      text: async () => "<html><body><h1>Title</h1><p>Content here</p></body></html>",
    });

    const req = makeRequest({ url: "https://example.com" });
    const res = await POST(req);
    const body = await res.json();

    expect(body.text).toContain("Title");
    expect(body.text).toContain("Content here");
    expect(body.text).not.toContain("<h1>");
  });

  it("returns 400 for non-URL strings", async () => {
    const req = makeRequest({ url: "not-a-url" });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 400 when url is missing", async () => {
    const req = makeRequest({});
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 422 when fetch returns non-ok (404)", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 404,
    });

    const req = makeRequest({ url: "https://example.com/not-found" });
    const res = await POST(req);
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body).toHaveProperty("error");
  });

  it("returns 422 when fetch throws (timeout / DNS failure)", async () => {
    mockFetch.mockRejectedValue(new Error("ECONNREFUSED"));

    const req = makeRequest({ url: "https://inaccessible.example.com" });
    const res = await POST(req);
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body).toHaveProperty("error");
  });

  describe("SSRF protection", () => {
    it.each([
      "http://localhost/admin",
      "http://127.0.0.1/secret",
      "http://169.254.169.254/latest/meta-data/",
      "http://10.0.0.1/internal",
      "http://192.168.1.1/router",
      "http://172.16.0.1/internal",
    ])("blocks private address: %s", async (url) => {
      const req = makeRequest({ url });
      const res = await POST(req);
      expect(res.status).toBe(400);
    });
  });
});
