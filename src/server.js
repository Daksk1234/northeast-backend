import express from "express";
import morgan from "morgan";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { connectDB } from "./db.js";
import baseRouter from "./routes/index.js";
import categoriesRouter from "./routes/categories.js";
import productsRouter from "./routes/products.js";
import uploadsRouter from "./routes/uploads.js";
import blogsRouter from "./routes/blogs.js";

dotenv.config();
const app = express();
app.use(cors({ origin: "*", credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use(morgan("dev"));

app.use("/api", baseRouter);
app.use("/api/categories", categoriesRouter);
app.use("/api/products", productsRouter);
app.use("/api/uploads", uploadsRouter);
app.use("/api/blogs", blogsRouter);

// static /uploads
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use("/uploads", express.static(path.resolve(__dirname, "../uploads")));

const PORT = process.env.PORT || 4050;
connectDB(process.env.MONGODB_URI)
  .then(() =>
    app.listen(PORT, () => console.log(`[api] http://localhost:${PORT}`))
  )
  .catch((e) => {
    console.error("[api] db connect failed", e);
    process.exit(1);
  });
