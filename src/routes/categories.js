import express from "express";
import { Category } from "../models/Category.js";

const router = express.Router();

// helpers
const normalizeProps = (props = []) =>
  (props || [])
    .map((p) => ({
      name: String(p?.name || "").trim(),
      values: (Array.isArray(p?.values) ? p.values : String(p?.values || ""))
        .split(",")
        .map((v) => String(v).trim())
        .filter(Boolean),
    }))
    .filter((p) => p.name);

router.get("/", async (req, res) => {
  const docs = await Category.find({})
    .populate("parent", "name")
    .sort({ createdAt: -1 })
    .lean();
  res.json(docs);
});

router.post("/", async (req, res) => {
  try {
    const { name, parentId, properties } = req.body || {};
    if (!name || !String(name).trim())
      return res.status(400).json({ error: "Category name is required" });

    const doc = await Category.create({
      name: String(name).trim(),
      parent: parentId || null,
      properties: normalizeProps(properties),
    });
    const populated = await doc.populate("parent", "name");
    res.status(201).json(populated);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server_error" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name, parentId, properties } = req.body || {};
    if (!name || !String(name).trim())
      return res.status(400).json({ error: "Category name is required" });

    const updated = await Category.findByIdAndUpdate(
      id,
      {
        $set: {
          name: String(name).trim(),
          parent: parentId || null,
          properties: normalizeProps(properties),
        },
      },
      { new: true }
    ).populate("parent", "name");
    res.json(updated);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server_error" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await Category.findByIdAndDelete(id);

    // orphan children -> set their parent to null
    await Category.updateMany({ parent: id }, { $set: { parent: null } });

    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server_error" });
  }
});

export default router;
