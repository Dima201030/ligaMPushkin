import { beforeEach, describe, expect, it, vi } from "vitest";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function apiNews(overrides: Record<string, unknown> = {}) {
  return {
    id: "post-1",
    slug: "winter-cup",
    title: "Зимний кубок",
    excerpt: "Итоги турнира",
    body: ["Первый абзац"],
    cover_url: "/api/files/cover",
    images: [
      { id: "img-1", url: "/api/files/photo-1", created_at: "2026-12-01T10:00:00Z" },
    ],
    tag: "Pairly",
    author: "Иван Петров",
    status: "published",
    published_at: "2026-12-01T10:00:00Z",
    reading_time: 2,
    ...overrides,
  };
}

describe("organizer-content mapNews", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("maps publication images and cover", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ news: [apiNews()] })));
    const { fetchOrganizerNews } = await import("./organizer-content");

    const news = await fetchOrganizerNews();

    expect(news).toHaveLength(1);
    expect(news[0].coverUrl).toBe("/api/files/cover");
    expect(news[0].images).toEqual([
      { id: "img-1", url: "/api/files/photo-1", createdAt: "2026-12-01T10:00:00Z" },
    ]);
  });

  it("defaults missing images to an empty array", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ news: [apiNews({ images: undefined })] })),
    );
    const { fetchOrganizerNews } = await import("./organizer-content");

    const news = await fetchOrganizerNews();

    expect(news[0].images).toEqual([]);
  });
});

describe("updateNews", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("sends the author name and content to the API", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ news: apiNews() }));
    vi.stubGlobal("fetch", fetchMock);
    const { updateNews } = await import("./organizer-content");

    const result = await updateNews("post-1", {
      title: "Зимний кубок",
      excerpt: "Итоги турнира",
      body: ["Первый абзац"],
      tag: "Pairly",
      authorName: "Иван Петров",
      status: "published",
    });

    expect(result.ok).toBe(true);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/organizer/news/post-1");
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(String(init.body))).toMatchObject({
      title: "Зимний кубок",
      author_name: "Иван Петров",
      status: "published",
      body: ["Первый абзац"],
    });
  });

  it("returns the API error message", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ message: "Заголовок слишком короткий" }, 400)),
    );
    const { updateNews } = await import("./organizer-content");

    const result = await updateNews("post-1", {
      title: "ok",
      excerpt: "",
      body: [],
      tag: "",
      authorName: "",
      status: "draft",
    });

    expect(result).toEqual({ ok: false, error: "Заголовок слишком короткий" });
  });
});

describe("news photos", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("uploads a photo as multipart form data", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        jsonResponse(
          { image: { id: "img-2", url: "/api/files/photo-2", created_at: "2026-12-02T10:00:00Z" } },
          201,
        ),
      );
    vi.stubGlobal("fetch", fetchMock);
    const { uploadNewsImage } = await import("./organizer-content");

    const file = new File(["image"], "photo.png", { type: "image/png" });
    const result = await uploadNewsImage("post-1", file);

    expect(result).toEqual({
      ok: true,
      image: { id: "img-2", url: "/api/files/photo-2", createdAt: "2026-12-02T10:00:00Z" },
    });
    const [, init] = fetchMock.mock.calls[0];
    expect(init.body).toBeInstanceOf(FormData);
    expect((init.body as FormData).get("file")).toBe(file);
  });

  it("deletes a photo by identifier", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    const { deleteNewsImage } = await import("./organizer-content");

    const result = await deleteNewsImage("post-1", "img-2");

    expect(result).toEqual({ ok: true });
    expect(String(fetchMock.mock.calls[0][0])).toContain("/organizer/news/post-1/images/img-2");
    expect(fetchMock.mock.calls[0][1].method).toBe("DELETE");
  });

  it("reports a failed cover upload", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ message: "Файл слишком большой" }, 413)),
    );
    const { uploadNewsCover } = await import("./organizer-content");

    const file = new File(["image"], "photo.png", { type: "image/png" });
    const result = await uploadNewsCover("post-1", file);

    expect(result).toEqual({ ok: false, error: "Файл слишком большой" });
  });
});
