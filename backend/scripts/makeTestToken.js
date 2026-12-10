// LOCAL TESTING ONLY. Do not commit this file.
// Creates a test player in the database and prints a login token for it,
// so you can test the protected endpoints without the real login.
//
// Run from the backend/ folder:
//   node scripts/makeTestToken.js            create or reuse the test player, print a token
//   node scripts/makeTestToken.js --fresh    delete the test player first (start from zero)
//   node scripts/makeTestToken.js --delete   delete the test player and exit

require("dotenv").config();
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const User = require("../src/models/User");

const EMAIL = "test.player@edurights.local";

const run = async () => {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    throw new Error("MONGO_URI and JWT_SECRET must both be set in backend/.env");
  }
  await mongoose.connect(process.env.MONGO_URI);

  if (process.argv.includes("--fresh") || process.argv.includes("--delete")) {
    await User.deleteOne({ email: EMAIL });
    console.log("Deleted the test player");
    if (process.argv.includes("--delete")) return;
  }

  let user = await User.findOne({ email: EMAIL });
  if (!user) {
    // The hash is not a real bcrypt hash, so nobody can log in as this user.
    user = await User.create({ name: "Test Player", email: EMAIL, passwordHash: "not-a-real-hash" });
  }

  // The payload key must be "id": middleware/auth.js reads decoded.id
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "1d" });

  console.log(`Test player: ${user.email} (level ${user.level}, ${user.points} points)`);
  console.log("\nTOKEN (valid for 1 day):\n" + token);
};

run()
  .catch((err) => {
    console.error("Failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());