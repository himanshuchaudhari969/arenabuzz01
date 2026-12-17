import dns from "node:dns";
import mongoose from "mongoose";

export async function connectDB({ mongoUri, dnsServers }) {
  if (!mongoUri) {
    throw new Error("MONGODB_URI is missing. Add it to backend/.env");
  }
  if (dnsServers.length > 0) {
    dns.setServers(dnsServers);
  }
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 15000 });
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
