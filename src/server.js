const express = require("express");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");

const app = express();
app.use(express.json({ limit: "32kb" }));
app.use(express.urlencoded({ extended: true }));

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "..", "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
const PORT = process.env.PORT || 3000;

async function readDb() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    return JSON.parse(await fs.readFile(DB_FILE, "utf8"));
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
    const initial = { guests: [] };
    await writeDb(initial);
    return initial;
  }
}

async function writeDb(db) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const temp = `${DB_FILE}.tmp`;
  await fs.writeFile(temp, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(temp, DB_FILE);
}

function makeToken() {
  return crypto.randomBytes(32).toString("hex");
}

// ── rotas originais ──────────────────────────────────────────────

app.get("/", (_req, res) => {
  res.json({
    name: "Guest Test API",
    status: "online",
    purpose: "Backend de teste para aplicativo próprio",
    endpoints: ["/health", "/guest/register", "/guest/session"]
  });
});

app.get("/health", (_req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.post("/guest/register", async (_req, res, next) => {
  try {
    const db = await readDb();
    const guestId = crypto.randomUUID();
    const token = makeToken();
    db.guests.push({ guestId, token, createdAt: new Date().toISOString() });
    await writeDb(db);
    res.status(201).json({ ok: true, guestId, token, message: "Conta Guest de teste criada." });
  } catch (err) {
    next(err);
  }
});

app.post("/guest/session", async (req, res, next) => {
  try {
    const token = req.body && req.body.token;
    if (typeof token !== "string" || token.length < 20) {
      return res.status(400).json({ ok: false, error: "Envie um token válido." });
    }
    const db = await readDb();
    const guest = db.guests.find((item) => item.token === token);
    if (!guest) {
      return res.status(401).json({ ok: false, error: "Sessão não encontrada." });
    }
    res.json({ ok: true, guestId: guest.guestId, createdAt: guest.createdAt });
  } catch (err) {
    next(err);
  }
});

// ── endpoints Free Fire — bypass de update + guest do Garena SDK ─

app.all("/open/update", (_req, res) => {
  res.json({ ret: 0, need_update: 0, message: "ok" });
});

app.all("/open/sdk/init", (_req, res) => {
  res.json({ ret: 0, message: "ok", data: {} });
});

app.post("/api/v2/oauth/guest:register", async (_req, res, next) => {
  try {
    const db = await readDb();
    const guestId = crypto.randomUUID();
    const token = makeToken();
    db.guests.push({ guestId, token, createdAt: new Date().toISOString() });
    await writeDb(db);
    res.json({ ret: 0, message: "ok", data: { uid: guestId, token, account_id: guestId } });
  } catch (err) {
    next(err);
  }
});

app.post("/api/v2/oauth/guest/token:grant", async (req, res, next) => {
  try {
    const db = await readDb();
    const uid = req.body?.uid;
    const guest = uid ? db.guests.find(g => g.guestId === uid) : null;
    const token = guest ? guest.token : makeToken();
    const id = guest ? guest.guestId : crypto.randomUUID();
    res.json({ ret: 0, message: "ok", data: { uid: id, access_token: token, open_id: "guest_" + id } });
  } catch (err) {
    next(err);
  }
});

app.post("/game/guest/bind", (_req, res) => {
  res.json({ ret: 0, message: "ok" });
});

app.all("/oauth/garena", async (_req, res, next) => {
  try {
    const db = await readDb();
    const guestId = crypto.randomUUID();
    const token = makeToken();
    db.guests.push({ guestId, token, createdAt: new Date().toISOString() });
    await writeDb(db);
    res.json({ ret: 0, message: "ok", data: { token, uid: guestId } });
  } catch (err) {
    next(err);
  }
});

// catch-all — qualquer endpoint do jogo que não foi mapeado retorna sucesso
// o log mostra no Railway quais rotas o jogo está chamando
app.use((req, res) => {
  console.log(`[FF CATCH] ${req.method} ${req.path}`, JSON.stringify(req.body));
  res.json({ ret: 0, result: 0, message: "ok", data: {} });
});

// ── error handler original ───────────────────────────────────────

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ ok: false, error: "Erro interno da API." });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Guest Test API ouvindo na porta ${PORT}`);
});
