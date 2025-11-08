import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  name: String,
  image: String,
  role: { type: String, enum: ["admin", "manager", "editor", "viewer"], default: "viewer" },
}, { timestamps: true });

export const User = mongoose.models.User || mongoose.model("User", userSchema);
