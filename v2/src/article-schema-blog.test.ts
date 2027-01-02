import { describe, expect, it } from "vitest";
import { articleSchema, createBlogArticleSchema } from "./article-schema";

const blogSchema = createBlogArticleSchema({
  authorIds: ["fictional-author"],
  imageExists: (imagePath) => imagePath === "/img/fictional-blog/sample.png",
});

const validBlog = {
  title: "A fictional blog title",
  summary: "A fictional blog summary",
  publishDate: "2026-03-02",
};

const issuePaths = (input: unknown, schema = blogSchema) => {
  const result = schema.safeParse(input);
  return result.success
    ? []
    : result.error.issues.map((issue) => issue.path.join("."));
};

describe("blog article schema", () => {
  it("accepts an article with none of the optional fields", () => {
    expect(issuePaths(validBlog)).toEqual([]);
  });

  it("accepts a registered author, and an image with its alt text", () => {
    expect(
      issuePaths({
        ...validBlog,
        author: "fictional-author",
        image: "/img/fictional-blog/sample.png",
        imageAlt: "A fictional alt text",
      }),
    ).toEqual([]);
  });

  it("rejects an author that is not registered", () => {
    expect(issuePaths({ ...validBlog, author: "unknown-author" })).toEqual([
      "author",
    ]);
  });

  it("rejects an image without imageAlt", () => {
    expect(
      issuePaths({ ...validBlog, image: "/img/fictional-blog/sample.png" }),
    ).toEqual(["imageAlt"]);
  });

  it("rejects imageAlt without an image, as a mistyped article", () => {
    expect(
      issuePaths({ ...validBlog, imageAlt: "A fictional alt text" }),
    ).toEqual(["image"]);
  });

  it("rejects an image whose file does not exist", () => {
    expect(
      issuePaths({
        ...validBlog,
        image: "/img/fictional-blog/missing.png",
        imageAlt: "A fictional alt text",
      }),
    ).toEqual(["image"]);
  });

  it("still rejects unknown keys, so the other kinds stay strict", () => {
    expect(issuePaths({ ...validBlog, unknownKey: "x" })).not.toEqual([]);
  });
});

describe("articleSchema for the other kinds", () => {
  it.each(["author", "image", "imageAlt"])(
    "rejects %s, which only the blog accepts",
    (field) => {
      const result = articleSchema.safeParse({
        ...validBlog,
        [field]: "fictional",
      });
      expect(result.success).toBe(false);
    },
  );
});
