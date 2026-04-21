import express from "express";
import path from "path";
import cors from "cors";
import { fileURLToPath } from "url";

import { clerkMiddleware } from "@clerk/express";
import { serve } from "inngest/express";

import { functions, inngest } from "./config/inngest.js";
import { ENV } from "./config/env.js";
import { connectDB } from "./config/db.js";
// import { Webhook } from "svix";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);




// app.post(
//   "/api/webhooks/clerk", 
//   express.raw({ type: "application/json" }), 
//   async (req, res) => {
//     const SIGNING_SECRET = process.env.CLERK_WEBHOOK_SECRET;
    
//     if (!SIGNING_SECRET) {
//       console.error("Missing CLERK_WEBHOOK_SECRET");
//       return res.status(400).send("Secret missing");
//     }
    
//     // 1. Get the headers from Clerk
//     const svix_id = req.headers["svix-id"];
//     const svix_timestamp = req.headers["svix-timestamp"];
//     const svix_signature = req.headers["svix-signature"];
    
//     if (!svix_id || !svix_timestamp || !svix_signature) {
//       return res.status(400).send("Error: Missing svix headers");
//     }
    
//     // 2. CRITICAL: Convert the raw Buffer into a string
//     const payload = req.body.toString("utf8");
    
//     // 3. Verify the payload
//     const wh = new Webhook(SIGNING_SECRET);
//     let evt;
//     // console.log("EVENT RECEIVED:", evt.type);
    
//     try {
//       evt = wh.verify(payload, {
//         "svix-id": svix_id,
//         "svix-timestamp": svix_timestamp,
//         "svix-signature": svix_signature,
//       });
//     } catch (err) {
//       console.error("Webhook verification failed:", err.message);
//       return res.status(400).send("Webhook verification failed");
//     }
    
//     // ✅ If it gets here, the signature matched!
//     console.log("Webhook verified successfully! Event type:", evt.type);
//     console.log("🔎 EXPRESS IS SENDING THIS ID:", evt.data.id);
    
//     // Send the event to Inngest or process it here
//     try {
//       await inngest.send({
//         name: `clerk/${evt.type}`, // Turns "user.created" into "clerk/user.created"
//         data:  evt.data,           // Passes the user data (id, email, etc.)
//       });
//       console.log(`✅ Event clerk/${evt.type} triggered in Inngest`);
//     } catch (inngestError) {
//       console.error("❌ Failed to trigger Inngest:", inngestError);
//     }
//     return res.status(200).json({ success: true });
//   }
// );

// app.use(express.json());
// app.use(
//   "/api/inngest",
//   express.raw({ type: "application/json" }),
//   serve({
//     client: inngest,
//     functions,
//     signingKey: ENV.INNGEST_SIGNING_KEY,
//   })
  
// );
// app.use(clerkMiddleware());

// // app.use("/api/inngest", serve({ client: inngest, functions }));
// // app.use("/api/inngest", serve({ client: inngest, functions }));
// // app.use(
// //   "/api/inngest",
// //   serve({
// //     client: inngest,
// //     functions,
// //     signingKey: ENV.INNGEST_SIGNING_KEY,
// //   })
// // );


app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "OK" });
});

// Production setup
// if (ENV.NODE_ENV === "production") {
//   app.use(express.static(path.join(__dirname, "../../admin", "dist")));

//   app.use((req, res) => {
//   res.sendFile(path.join(__dirname, "../../admin", "dist", "index.html"));
//   });
// }

app.use(express.json());
app.use(clerkMiddleware()); // adds auth object under the req => req.auth
app.use(cors({ origin: ENV.CLIENT_URL, credentials: true })); // credentials: true allows the browser to send the cookies to the server with the request

app.use("/api/inngest", serve({ client: inngest, functions }));


if (ENV.NODE_ENV === "production") {
  console.log("Production mode - no frontend served");
}

const startServer = async () => {
  try {
    await connectDB();

    const PORT = process.env.PORT || ENV.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Database connection failed", error);
    process.exit(1);
  }
};

startServer();