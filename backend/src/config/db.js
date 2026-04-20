import mongoose from "mongoose";
import { ENV } from "./env.js";

export const connectDB = async () => {
    // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
    if (mongoose.connection.readyState >= 1) {
        console.log("✅ Using existing MONGODB connection");
        return;
    }

    try {
        const conn = await mongoose.connect(ENV.DB_URL);
        console.log(`✅ Connected to MONGODB: ${conn.connection.host}`);
    } catch (error) {
        console.error("❌ MONGODB connection error:", error.message);
        // In development, you might not want to kill the whole process
        // process.exit(1); 
    }
}