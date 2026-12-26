import "dotenv/config";

// "a, b" → ["a", "b"]
const list = (value) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

// The live website may always call the API: its own domain and its Vercel address.
const SITE_ORIGINS = ["https://arenabuzz.in", "https://arenabuzz.vercel.app"];

// All environment variables are read here, nowhere else.
export const config = {
  port: Number(process.env.PORT) || 5000,
  // Website addresses allowed to call the API. CLIENT_ORIGIN adds more, comma separated, no slash at the end.
  clientOrigin: [
    ...SITE_ORIGINS,
    ...list(process.env.CLIENT_ORIGIN || "http://localhost:3000").map((url) => url.replace(/\/+$/, "")),
  ],
  // Number of proxies in front of the server (Render has 1). Needed for the login rate limit.
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
  mongoUri: process.env.MONGODB_URI,
  // Optional. Only needed where Node cannot look up the Atlas address itself.
  dnsServers: list(process.env.DNS_SERVERS || ""),
  // Set by `npm run create-admin`.
  admin: {
    username: process.env.ADMIN_USERNAME || "",
    passwordHash: process.env.ADMIN_PASSWORD_HASH || "",
    jwtSecret: process.env.JWT_SECRET || "",
  },
};
