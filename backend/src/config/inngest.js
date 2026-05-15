import {Inngest} from "inngest";
import {connectDB} from "./db.js";
import {User} from "../models/user.model.js";

// export const inngest = new Inngest({ id: "ecommerce-app" });
export const inngest = new Inngest({id: "expo-ecom-app"});

export const syncUser = inngest.createFunction(
  { id: "sync-user", triggers: [{ event: "clerk/user.created" }] },
  async ({ event }) => {
    await connectDB();

    const {
      id,
      email_addresses = [],
      first_name,
      last_name,
      image_url,
    } = event.data || {};

    const email = email_addresses[0]?.email_address;
    const name = `${first_name || ""} ${last_name || ""}`.trim();

    if (!id || !email) {
      throw new Error("Missing required user data");
    }

    await User.findOneAndUpdate(
      { clerkId: id }, // unique identifier
      {
        clerkId: id,
        name,
        email,
        firstName: first_name,
        lastName: last_name,
        imageUrl: image_url,
      },
      {
        upsert: true,  // create if not exists
        new: true,
      }
    );

    console.log("✅ User saved");

    return { success: true };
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