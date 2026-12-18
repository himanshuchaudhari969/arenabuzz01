import "dotenv/config";

// All environment variables are read here, nowhere else.
export const config = {
  port: Number(process.env.PORT) || 5000,
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:3000",
  mongoUri: process.env.MONGODB_URI,
  // Optional. Only needed where Node cannot look up the Atlas address itself.
  dnsServers: (process.env.DNS_SERVERS || "")
    .split(",")
    .map((server) => server.trim())
    .filter(Boolean),
  // Set by `npm run create-admin`.
  admin: {
    username: process.env.ADMIN_USERNAME || "",
    passwordHash: process.env.ADMIN_PASSWORD_HASH || "",
    jwtSecret: process.env.JWT_SECRET || "",
  },
};
