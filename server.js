const express = require("express");
const { MongoClient } = require("mongodb");

const app = express();
const PORT = 5050;

/* ---------- MIDDLEWARE ---------- */
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static("public"));

/* ---------- ENV VARIABLES ---------- */
const username = process.env.MONGO_USERNAME;
const password = process.env.MONGO_PASSWORD;
const host = process.env.MONGO_HOST;
const mongoPort = process.env.MONGO_PORT;
const dbName = process.env.MONGO_INITDB_DATABASE;

const MONGO_URL = `mongodb://${username}:${password}@${host}:${mongoPort}`;
const client = new MongoClient(MONGO_URL);

let db;
let isReady = false;

/* ---------- HEALTH CHECKS ---------- */
app.get("/health/live", (req, res) => {
    res.status(200).send("ALIVE");
});

app.get("/health/ready", (req, res) => {
    if (isReady) {
        res.status(200).send("READY");
    } else {
        res.status(503).send("NOT READY");
    }
});

/* ---------- DB CONNECTION ---------- */
async function connectToMongo() {
    try {
        await client.connect();
        db = client.db(dbName);
        isReady = true;
        console.log("✅ MongoDB connected");
    } catch (err) {
        console.error("❌ MongoDB connection failed:", err);
    }
}

/* ---------- ROUTES ---------- */
app.post("/addUser", async (req, res) => {
    try {
        const { email, username, password } = req.body;

        // Basic validation
        if (!email || !username || !password) {
            return res.status(400).send("Missing required fields");
        }

        await db.collection("users").insertOne({
            email,
            username,
            password, // NOTE: hash in real apps
            createdAt: new Date()
        });

        // 🔥 Redirect on SUCCESS
        return res.redirect(302, "https://itdefined.org/");
    } catch (err) {
        console.error("❌ Error adding user:", err);
        return res.status(500).send("Internal Server Error");
    }
});

/* ---------- START SERVER ---------- */
app.listen(PORT, async () => {
    await connectToMongo();
    console.log(`🚀 Server running on port ${PORT}`);
});
