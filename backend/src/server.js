import express from "express";
import path from "path";
import { clerkMiddleware } from "@clerk/express";
import { serve } from "inngest/express";
import cors from "cors";

import { functions, inngest } from "./config/inngest.js";
import { ENV } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { Webhook } from "svix";

import adminRoutes from "./routes/admin.route.js";
import userRoutes from "./routes/user.route.js";

const app = express();
const __dirname = path.resolve();

// Middlewares
app.use(cors({
  origin: ENV.CLIENT_URL,
  credentials: true,
}));
app.use(clerkMiddleware());


app.post("/api/webhook/clerk", express.raw({ type: "application/json" }), async (req, res) => {
  try {
    const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;
    
    const headers = req.headers;
    const payload = req.body;
    
    const wh = new Webhook(WEBHOOK_SECRET);
    
    const evt = wh.verify(payload, {
      "svix-id": headers["svix-id"],
      "svix-timestamp": headers["svix-timestamp"],
      "svix-signature": headers["svix-signature"],
    });

    // 👉 Send event to Inngest
    await inngest.send({
      name: `clerk/${evt.type}`, // e.g. clerk/user.created
      data: evt.data,
    });
    
    res.status(200).json({ success: true });
    
  } catch (err) {
    console.error("❌ Clerk webhook error:", err);
    res.status(400).json({ error: "Webhook failed" });
  }
});

app.use(express.json());

// Inngest route
app.use("/api/inngest", serve({ client: inngest, functions }));

app.use("/api/admin",adminRoutes);
app.use("/api/users",userRoutes);


app.get("/api/hello", async function (req, res, next) {
  await inngest.send({
    name: "test/hello.world",
    data: {
      email: "testUser@example.com",
    },
  }).catch(err => next(err));
  res.json({ message: 'Event sent!' });
});

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({ message: "Ok" });
});

// Production setup
if (ENV.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "../admin/dist")));

  app.get("/*any", (req, res) => {
    res.sendFile(path.join(__dirname, "../admin/dist/index.html"));
  });
}

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Internal Server Error" });
});

// Start server
const startServer = async () => {
  await connectDB();

  const PORT = ENV.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();