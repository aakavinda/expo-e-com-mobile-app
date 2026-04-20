import {Inngest} from "inngest";
import {connectDB} from "./db.js";
import {User} from "../models/user.model.js";

// export const inngest = new Inngest({ id: "ecommerce-app" });
export const inngest = new Inngest({id: "ecommerce-app"});

export const syncUser = inngest.createFunction(
  // ✅ ARGUMENT 1: Configuration (ID and Event in ONE object)
  // { id: "sync-user", event: "clerk/user.created" }, 
  { id: "sync-user", triggers: [{ event: "clerk/user.created" }] },
  // ✅ ARGUMENT 2: The Handler Function
  async ({ event }) => {
    try {
      await connectDB();
      console.log("🔎 INNGEST RECEIVED THIS DATA:", JSON.stringify(event.data, null, 2));
      
      // 1. Stop processing if data is missing entirely
      if (!event.data || !event.data.id) {
         console.log("Skipping: No user data provided.");
         return { message: "Skipped" };
      }

      const { id, email_addresses, first_name, last_name, image_url } = event.data;
  
      // 2. Safely extract values without crashing
      const email = (email_addresses && email_addresses.length > 0) 
          ? email_addresses[0].email_address 
          : "";

      const newUser = {
        clerkId: id,
        email: email,
        name: `${first_name || ""} ${last_name || ""}`.trim() || "User",
        imageUrl: image_url || "",
        addresses: [],
        wishlist: [],
      };
      
      console.log("⏳ Trying to save to DB:", newUser);
      await User.create(newUser);
      console.log("✅ User synced successfully");

    } catch (error) {
      console.error("❌ ERROR SAVING TO MONGODB:", error);
      throw error; 
    }
  }
);

export const deleteUserFromDB = inngest.createFunction(
  // ✅ ARGUMENT 1: Configuration (ID and Event in ONE object)
  // { id: "delete-user-from-db", event: "clerk/user.deleted" },
  { id: "delete-user-from-db", triggers: [{ event: "clerk/user.deleted" }] },
  
  // ✅ ARGUMENT 2: The Handler Function
  async ({ event }) => {
    await connectDB();

    const { id } = event.data;
    if (!id) return; // Quick safety check
    
    await User.deleteOne({ clerkId: id });
    console.log(`🗑️ User ${id} successfully deleted from MongoDB`);
  }
);

export const functions = [syncUser, deleteUserFromDB];