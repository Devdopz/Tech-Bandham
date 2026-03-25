import "dotenv/config";

import app from "./app";
import connectDB from "./config/db";
import { migrateLegacyLikes } from "./utils/migrateLegacyLikes";

const PORT = Number(process.env.PORT) || 5000;

const startServer = async (): Promise<void> => {
  await connectDB();
  await migrateLegacyLikes();

  app.listen(PORT, () => {
    console.log(`TechBandham API running on port ${PORT}`);
  });
};

startServer().catch((error: unknown) => {
  console.error("Server startup failed:", error);
  process.exit(1);
});
