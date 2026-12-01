import express from "express";
import dotenv from "dotenv";
import admin from "firebase-admin";

dotenv.config();
const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static("public"));

let firebaseReady = false;
try {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
    firebaseReady = true;
    console.log("Firebase Admin authentication enabled.");
  }
} catch (error) {
  console.error("Firebase Admin setup error:", error.message);
}

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (firebaseReady) {
    try {
      req.user = await admin.auth().verifyIdToken(token);
      return next();
    } catch {
      return res.status(401).json({ error: "Sesi login tidak valid. Silakan login ulang." });
    }
  }
  if (process.env.DEV_AUTH_BYPASS === "true") {
    req.user = { uid: "local-dev-user" };
    return next();
  }
  return res.status(503).json({ error: "Autentikasi belum dikonfigurasi. Hubungkan Firebase terlebih dahulu." });
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "ARVE AI", model: process.env.GROQ_MODEL || "openai/gpt-oss-120b" });
});

app.post("/api/chat", requireAuth, async (req, res) => {
  try {
    const message = String(req.body?.message || "").trim();
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-12) : [];
    if (!message) return res.status(400).json({ error: "Pesan masih kosong." });
    if (message.length > 12000) return res.status(413).json({ error: "Pesan terlalu panjang (maksimal 12.000 karakter)." });
    if (!process.env.GROQ_API_KEY || process.env.GROQ_API_KEY.startsWith("isi_")) {
      return res.status(503).json({ error: "GROQ_API_KEY belum diisi pada Environment Variables." });
    }

    const safeHistory = history
      .filter(m => ["user", "assistant"].includes(m?.role) && typeof m?.content === "string")
      .map(m => ({ role: m.role, content: m.content.slice(0, 12000) }));

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        messages: [
          { role: "system", content: "Kamu adalah ARVE AI, asisten yang cerdas, ramah, jujur, dan membantu. Jawab dalam bahasa yang digunakan pengguna. Berikan penjelasan jelas dan kode yang rapi bila diminta. Jangan mengarang fakta; katakan jika tidak yakin." },
          ...safeHistory,
          { role: "user", content: message }
        ],
        max_tokens: 1200,
        temperature: 0.7
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("Groq error:", response.status, data);
      return res.status(response.status).json({
        error: data?.error?.message || `Provider AI error (${response.status}). Periksa model, API key, dan batas pemakaian.`
      });
    }
    const reply = data?.choices?.[0]?.message?.content;
    if (!reply) return res.status(502).json({ error: "Provider tidak mengirim jawaban." });
    res.json({ reply });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server ARVE AI mengalami kesalahan." });
  }
});

const port = Number(process.env.PORT || 3000);
app.listen(port, "0.0.0.0", () => console.log(`ARVE AI running on port ${port}`));
