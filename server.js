import express from "express";
import admin from "firebase-admin";
import Redis from "ioredis";

const app = express();
const redis = new Redis(process.env.REDIS_URL); rediss://default:AYj0AAIjcDEzNGEzYWZkYjIwMmU0MWNhYWVkN2E4MTk1MDFkZWUxM3AxMA@capable-muskox-35060.upstash.io:6379

admin.initializeApp({
  credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)),
});
const db = admin.firestore();

app.get("/joborders", async (req, res) => {
  try {
    let cached = await redis.get("joborders");
    if (cached) {
      console.log("Serving from Redis");
      return res.json(JSON.parse(cached));
    }

    console.log("Fetching from Firestore");
    const snapshot = await db.collection("joborders").get();
    const jobOrders = snapshot.docs.map(doc => ({
      docId: doc.id,
      ...doc.data()
    }));

    await redis.set("joborders", JSON.stringify(jobOrders), "EX", 30); // 30 sec TTL
    res.json(jobOrders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

app.listen(3000, () => console.log("Server running on port 3000"));
