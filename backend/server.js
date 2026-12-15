import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { prepareDatabase } from "./utils/prepareDatabase.js";

const port = Number(process.env.PORT) || 5000;

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET must be set to a random value of at least 32 characters.");
}

connectDB()
  .then(prepareDatabase)
  .then(() => {
    app.listen(port, () => console.log(`SpendWise API listening on port ${port}`));
  })
  .catch((error) => {
    console.error("Failed to start SpendWise API:", error.message);
    process.exitCode = 1;
  });
