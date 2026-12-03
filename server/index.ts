import express from "express";
import { extractHandler } from "./extract";

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(express.json({ limit: "1mb" }));

// Allow local Vite dev server and browser clients to call /api/extract.
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.post("/api/extract", extractHandler);

app.listen(PORT, () => {
  console.log(`Transporter backend listening on port ${PORT}`);
});
