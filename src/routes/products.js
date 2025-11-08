import express from "express";
import { Product } from "../models/Product.js";

const router = express.Router();

// List
router.get("/", async (_req, res) => {
  const docs = await Product.find({})
    .populate("category", "name parent")
    .sort({ createdAt: -1 })
    .lean();
  res.json(docs);
});

// Read
router.get("/:id", async (req, res) => {
  const doc = await Product.findById(req.params.id).lean();
  if (!doc) return res.status(404).json({ error: "not_found" });
  res.json(doc);
});

// Create
router.post("/", async (req, res) => {
  try {
    const { title, description, price, images, category, properties } =
      req.body || {};
    if (!title) return res.status(400).json({ error: "title_required" });
    const doc = await Product.create({
      title: String(title).trim(),
      description: String(description || ""),
      price: Number(price || 0),
      images: Array.isArray(images) ? images : [],
      category: category || null,
      properties: properties || {},
    });
    res.status(201).json(doc);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server_error" });
  }
});

// Update
router.put("/:id", async (req, res) => {
  try {
    const { title, description, price, images, category, properties } =
      req.body || {};
    if (!title) return res.status(400).json({ error: "title_required" });
    const doc = await Product.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          title: String(title).trim(),
          description: String(description || ""),
          price: Number(price || 0),
          images: Array.isArray(images) ? images : [],
          category: category || null,
          properties: properties || {},
        },
      },
      { new: true }
    );
    res.json(doc);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server_error" });
  }
});

// Delete
router.delete("/:id", async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server_error" });
  }
});

export default router;
