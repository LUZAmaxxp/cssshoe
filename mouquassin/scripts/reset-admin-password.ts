import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI!;

async function resetPassword() {
  if (!MONGODB_URI) {
    console.error("MONGODB_URI is not defined");
    process.exit(1);
  }

  const email = "admin@lyzane.com";
  const newPassword = "admin123";

  await mongoose.connect(MONGODB_URI);
  const db = mongoose.connection.db!;

  const passwordHash = await bcrypt.hash(newPassword, 12);

  const result = await db.collection("users").updateOne(
    { email },
    { $set: { password: passwordHash } }
  );

  if (result.matchedCount === 0) {
    console.log("No user found with email:", email);
  } else {
    console.log("Password reset for:", email);
    console.log("New password:", newPassword);
  }

  await mongoose.disconnect();
}

resetPassword().catch(console.error);
