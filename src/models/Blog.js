import mongoose from "mongoose";

const layoutSchema = new mongoose.Schema(
  {
    order: { type: Number, default: 0 }, // render order
    align: {
      type: String,
      enum: ["left", "right", "center", "stretch"],
      default: "stretch",
    },
    width: {
      type: String,
      enum: ["full", "1/2", "1/3", "2/3", "1/4", "3/4"],
      default: "full",
    },
    // Optional grid for editors that capture coordinates:
    x: { type: Number, default: 0 },
    y: { type: Number, default: 0 },
    w: { type: Number, default: 12 },
    h: { type: Number, default: 1 },
    // Responsive knobs (optional):
    responsive: {
      mobile: { type: Object, default: {} },
      tablet: { type: Object, default: {} },
      desktop: { type: Object, default: {} },
    },
  },
  { _id: false }
);

const blockSchema = new mongoose.Schema(
  {
    // Stable block id so client can track selections during editing
    id: {
      type: String,
      default: () => new mongoose.Types.ObjectId().toString(),
    },
    type: { type: String, required: true, trim: true },
    props: { type: mongoose.Schema.Types.Mixed, default: {} },
    layout: { type: layoutSchema, default: () => ({}) },
  },
  { _id: false }
);

const blogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    excerpt: { type: String, default: "" },
    coverImage: { type: String, default: "" },
    status: { type: String, enum: ["draft", "published"], default: "draft" },
    tags: { type: [String], default: [] },

    // For auditing (optional)
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    authorName: { type: String, default: "" },

    // Editor content:
    blocks: { type: [blockSchema], default: [] },

    // Limits captured for reference (the server also enforces)
    limits: {
      maxBlocks: { type: Number, default: 60 },
      maxComplexity: { type: Number, default: 120 },
    },

    // Free-form settings for future use (SEO, theme, palette…)
    settings: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export const Blog = mongoose.models.Blog || mongoose.model("Blog", blogSchema);
