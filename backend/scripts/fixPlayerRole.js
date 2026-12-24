// ONE-TIME DATA FIX. Run once, from the backend/ folder, after the role rename is merged:
//   node scripts/fixPlayerRole.js
//
// Accounts registered while the backend still used the role word "player" are stored
// with role: "player". The User model now only allows "user" or "admin", so saving
// one of those accounts (for example after a quiz) fails validation. This changes
// them to "user". It only touches accounts whose role is exactly "player".
// Safe to run more than once.

require("dotenv").config();
const mongoose = require("mongoose");

const run = async () => {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not set in backend/.env");
  await mongoose.connect(process.env.MONGO_URI);

  // Use the raw collection so the model's enum doesn't reject the old value
  const users = mongoose.connection.collection("users");
  const before = await users.countDocuments({ role: "player" });
  const result = await users.updateMany({ role: "player" }, { $set: { role: "user" } });
  console.log(`Accounts with role "player" before: ${before}`);
  console.log(`Updated to "user": ${result.modifiedCount}`);
};

run()
  .catch((err) => {
    console.error("Failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());