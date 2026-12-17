import "dotenv/config";

// All environment variables are read here, nowhere else.
export const config = {
  port: Number(process.env.PORT) || 5000,
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:3000",
};
