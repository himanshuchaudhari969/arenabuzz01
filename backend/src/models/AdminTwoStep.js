import mongoose from "mongoose";

// Two-step login of the one admin: at most one document, with _id "admin".
// The secret is encrypted and the backup codes are hashed (services/twoStepService.js).
const adminTwoStepSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    enabled: { type: Boolean, default: false },
    pendingSecret: String, // shown as a QR code, not confirmed yet
    secret: String,
    lastStep: Number, // the newest code used, so no code works twice
    backupHashes: [String],
  },
  { timestamps: true },
);

export default mongoose.model("AdminTwoStep", adminTwoStepSchema);
