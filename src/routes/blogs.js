import express from "express";
import slugify from "slugify";
import { Blog } from "../models/Blog.js";

/**
 * Component library — 20+ useful blocks your admin UI can present.
 * Each has a weight (for complexity-budget enforcement) and defaultProps.
 */
const COMPONENT_LIBRARY = [
  { type: "heading", weight: 1, defaultProps: { level: 2, text: "Heading" } },
  {
    type: "subheading",
    weight: 1,
    defaultProps: { level: 3, text: "Subheading" },
  },
  { type: "paragraph", weight: 1, defaultProps: { text: "Start writing…" } },
  { type: "image", weight: 2, defaultProps: { src: "", alt: "", caption: "" } },
  { type: "gallery", weight: 3, defaultProps: { images: [] } },
  { type: "video", weight: 3, defaultProps: { url: "" } },
  { type: "quote", weight: 1, defaultProps: { text: "Quote", cite: "" } },
  {
    type: "code",
    weight: 2,
    defaultProps: { language: "javascript", code: "// ..." },
  },
  {
    type: "table",
    weight: 3,
    defaultProps: { headers: ["A", "B"], rows: [["", ""]] },
  },
  {
    type: "list-bulleted",
    weight: 1,
    defaultProps: { items: ["Point 1", "Point 2"] },
  },
  {
    type: "list-numbered",
    weight: 1,
    defaultProps: { items: ["Step 1", "Step 2"] },
  },
  {
    type: "button",
    weight: 1,
    defaultProps: { text: "Learn more", href: "#" },
  },
  {
    type: "button-row",
    weight: 2,
    defaultProps: { buttons: [{ text: "Primary", href: "#" }] },
  },
  { type: "divider", weight: 0.5, defaultProps: {} },
  { type: "spacer", weight: 0.5, defaultProps: { size: "md" } },
  {
    type: "card",
    weight: 2,
    defaultProps: { title: "Card title", body: "Card body", image: "" },
  },
  { type: "stat", weight: 1, defaultProps: { label: "Users", value: "1,234" } },
  { type: "faq", weight: 2, defaultProps: { items: [{ q: "Q?", a: "A." }] } },
  {
    type: "timeline",
    weight: 3,
    defaultProps: { items: [{ title: "Event", time: "2025", body: "…" }] },
  },
  {
    type: "two-column",
    weight: 3,
    defaultProps: {
      left: { type: "paragraph", text: "" },
      right: { type: "image", src: "" },
    },
  },
  {
    type: "three-column",
    weight: 4,
    defaultProps: {
      cols: [
        { type: "paragraph", text: "" },
        { type: "paragraph", text: "" },
        { type: "paragraph", text: "" },
      ],
    },
  },
  {
    type: "hero",
    weight: 4,
    defaultProps: { title: "Hero title", subtitle: "", image: "" },
  },
  { type: "map-embed", weight: 3, defaultProps: { url: "" } },
];

const LIB_BY_TYPE = new Map(COMPONENT_LIBRARY.map((c) => [c.type, c]));
const DEFAULT_MAX_BLOCKS = Number(process.env.BLOG_MAX_BLOCKS || 60);
const DEFAULT_MAX_COMPLEXITY = Number(process.env.BLOG_MAX_COMPLEXITY || 120);

const router = express.Router();

/** --- Helpers / Validation --- */

function normalizeSlug(input) {
  return slugify(String(input || "").trim(), { lower: true, strict: true });
}

function computeComplexity(blocks = []) {
  return (blocks || []).reduce((sum, b) => {
    const meta = LIB_BY_TYPE.get(b?.type);
    return sum + (meta?.weight || 1);
  }, 0);
}

function validateBlocks(blocks = []) {
  const errors = [];
  const norm = [];
  (blocks || []).forEach((b, idx) => {
    const t = b?.type;
    if (!t || !LIB_BY_TYPE.has(t)) {
      errors.push(`blocks[${idx}]: unsupported type "${t}"`);
      return;
    }
    const layout = {
      order: typeof b?.layout?.order === "number" ? b.layout.order : idx,
      align: ["left", "right", "center", "stretch"].includes(b?.layout?.align)
        ? b.layout.align
        : "stretch",
      width: ["full", "1/2", "1/3", "2/3", "1/4", "3/4"].includes(
        b?.layout?.width
      )
        ? b.layout.width
        : "full",
      x: Number.isFinite(b?.layout?.x) ? b.layout.x : 0,
      y: Number.isFinite(b?.layout?.y) ? b.layout.y : 0,
      w: Number.isFinite(b?.layout?.w) ? b.layout.w : 12,
      h: Number.isFinite(b?.layout?.h) ? b.layout.h : 1,
      responsive: b?.layout?.responsive || {},
    };
    norm.push({
      id: b?.id || new Date().getTime().toString() + "-" + idx,
      type: t,
      props: b?.props || {},
      layout,
    });
  });
  return { errors, blocks: norm };
}

/** --- GET: component library (for the admin editor palette) --- */
router.get("/components", (_req, res) => {
  res.json({ components: COMPONENT_LIBRARY });
});

/** --- LIST blogs --- */
router.get("/", async (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
  const search = String(req.query.search || "").trim();

  const filter = {};
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: "i" } },
      { slug: { $regex: search, $options: "i" } },
      { tags: { $elemMatch: { $regex: search, $options: "i" } } },
    ];
  }

  const [rows, total] = await Promise.all([
    Blog.find(filter)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Blog.countDocuments(filter),
  ]);

  res.json({ rows, total, page, limit });
});

/** --- READ by id --- */
router.get("/:id", async (req, res) => {
  const doc = await Blog.findById(req.params.id).lean();
  if (!doc) return res.status(404).json({ error: "not_found" });
  res.json(doc);
});

/** --- READ by slug (optional helper) --- */
router.get("/slug/:slug", async (req, res) => {
  const doc = await Blog.findOne({ slug: req.params.slug }).lean();
  if (!doc) return res.status(404).json({ error: "not_found" });
  res.json(doc);
});

/** --- CREATE --- */
router.post("/", async (req, res) => {
  try {
    const {
      title,
      slug,
      excerpt,
      coverImage,
      status = "draft",
      tags = [],
      authorId = null,
      authorName = "",
      blocks = [],
      limits = {},
    } = req.body || {};

    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: "title_required" });
    }

    const safeSlug = normalizeSlug(slug || title);
    const exists = await Blog.findOne({ slug: safeSlug }).lean();
    if (exists) return res.status(409).json({ error: "slug_exists" });

    // Normalize & validate blocks
    const { errors, blocks: normBlocks } = validateBlocks(blocks);
    if (errors.length)
      return res.status(422).json({ error: "invalid_blocks", details: errors });

    // Enforce limits
    const maxBlocks = Number(limits?.maxBlocks || DEFAULT_MAX_BLOCKS);
    const maxComplexity = Number(
      limits?.maxComplexity || DEFAULT_MAX_COMPLEXITY
    );

    if (normBlocks.length > maxBlocks) {
      return res
        .status(422)
        .json({
          error: "too_many_blocks",
          max: maxBlocks,
          actual: normBlocks.length,
        });
    }
    const complexity = computeComplexity(normBlocks);
    if (complexity > maxComplexity) {
      return res
        .status(422)
        .json({ error: "too_complex", max: maxComplexity, actual: complexity });
    }

    const doc = await Blog.create({
      title: String(title).trim(),
      slug: safeSlug,
      excerpt: String(excerpt || ""),
      coverImage: String(coverImage || ""),
      status: ["draft", "published"].includes(status) ? status : "draft",
      tags: (Array.isArray(tags) ? tags : [])
        .map((t) => String(t).trim())
        .filter(Boolean),
      authorId,
      authorName: String(authorName || ""),
      blocks: normBlocks,
      limits: { maxBlocks, maxComplexity },
      settings: req.body?.settings || {},
    });

    res.status(201).json(doc);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server_error" });
  }
});

/** --- UPDATE --- */
router.put("/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const current = await Blog.findById(id);
    if (!current) return res.status(404).json({ error: "not_found" });

    const nextTitle = req.body?.title ?? current.title;
    if (!nextTitle || !String(nextTitle).trim()) {
      return res.status(400).json({ error: "title_required" });
    }

    let nextSlug = current.slug;
    if (req.body?.slug || req.body?.title) {
      const candidate = normalizeSlug(req.body?.slug || nextTitle);
      if (candidate !== current.slug) {
        const exists = await Blog.findOne({
          slug: candidate,
          _id: { $ne: id },
        }).lean();
        if (exists) return res.status(409).json({ error: "slug_exists" });
        nextSlug = candidate;
      }
    }

    // Blocks & limits
    const { errors, blocks: normBlocks } = validateBlocks(
      req.body?.blocks ?? current.blocks
    );
    if (errors.length)
      return res.status(422).json({ error: "invalid_blocks", details: errors });

    const maxBlocks = Number(
      (req.body?.limits?.maxBlocks ?? current.limits?.maxBlocks) ||
        DEFAULT_MAX_BLOCKS
    );
    const maxComplexity = Number(
      (req.body?.limits?.maxComplexity ?? current.limits?.maxComplexity) ||
        DEFAULT_MAX_COMPLEXITY
    );

    if (normBlocks.length > maxBlocks) {
      return res
        .status(422)
        .json({
          error: "too_many_blocks",
          max: maxBlocks,
          actual: normBlocks.length,
        });
    }
    const complexity = computeComplexity(normBlocks);
    if (complexity > maxComplexity) {
      return res
        .status(422)
        .json({ error: "too_complex", max: maxComplexity, actual: complexity });
    }

    current.title = String(nextTitle).trim();
    current.slug = nextSlug;
    current.excerpt = String(req.body?.excerpt ?? current.excerpt);
    current.coverImage = String(req.body?.coverImage ?? current.coverImage);
    current.status = ["draft", "published"].includes(req.body?.status)
      ? req.body.status
      : current.status;
    current.tags = Array.isArray(req.body?.tags)
      ? req.body.tags.map((t) => String(t).trim()).filter(Boolean)
      : current.tags;
    current.authorId = req.body?.authorId ?? current.authorId;
    current.authorName = String(req.body?.authorName ?? current.authorName);
    current.blocks = normBlocks;
    current.limits = { maxBlocks, maxComplexity };
    current.settings = req.body?.settings ?? current.settings;

    const saved = await current.save();
    res.json(saved);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server_error" });
  }
});

/** --- DELETE --- */
router.delete("/:id", async (req, res) => {
  try {
    await Blog.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server_error" });
  }
});

export default router;
