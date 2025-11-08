import express from "express";
import { User } from "../models/User.js";

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({ ok: true, service: "ne-admin-backend" });
});

// Basic example endpoint to upsert role for a user (for bootstrap/testing)
router.post("/admin/seed-role", async (req, res) => {
  try {
    const { email, role="admin", name, image } = req.body || {};
    if(!email) return res.status(400).json({ error: "email is required"});
    const doc = await User.findOneAndUpdate(
      { email: email.toLowerCase() },
      { $set: { role, name, image } },
      { upsert: true, new: true }
    );
    res.json({ ok: true, user: doc });
  } catch (e){
    console.error(e);
    res.status(500).json({ error: "server_error" });
  }
});

export default router;
