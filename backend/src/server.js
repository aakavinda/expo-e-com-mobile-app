import express from "express";
import path from "path";
import { fileURLToPath } from "url";

import { clerkMiddleware } from '@clerk/express';
import { serve } from "inngest/express";


import { functions, inngest } from "../config/inngest.js";

import { ENV } from "../config/env.js";
import { connectDB } from "../config/db.js";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json());
app.use(clerkMiddleware());

app.use("/api/inngest", serve({ client: inngest, functions }));

app.get("/api/health", (req,res)=> {
 res.status(200).json({message: "Success"});
});

// make our app ready for deployment
if(ENV.NODE_ENV === "production"){
    app.use(express.static(path.join(__dirname, "../admin/dist")));

    app.get("/{*any}",(req,res)=>{
        res.sendFile(path.join(__dirname,"../admin/","dist","index.html"));
    })
}

const startServer = async () => {
  try {
    await connectDB(); // wait until DB connects

    app.listen(ENV.PORT, () => {
      console.log("Server is up and running");
    });

  } catch (error) {
    console.error("Database connection failed", error);
    process.exit(1); // stop app
  }
};

startServer();