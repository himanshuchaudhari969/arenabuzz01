import mongoose from "mongoose";

// Field definitions shared by several models.

export const requiredRef = (model) => ({
  type: mongoose.Schema.Types.ObjectId,
  ref: model,
  required: true,
});

export const optionalRef = (model) => ({
  type: mongoose.Schema.Types.ObjectId,
  ref: model,
  default: null,
});

// Where a live-data write came from.
export const source = {
  type: String,
  enum: ["admin", "api"],
  required: true,
};

// A whole number that is never negative (kills, points, seconds).
export const count = {
  type: Number,
  min: 0,
  default: 0,
  validate: { validator: Number.isInteger, message: "{PATH} must be a whole number" },
};

// An optional web address (http/https) or a path on our site (/images/...).
// Nothing else, so a link can never run script (javascript:...).
export const isWebUrl = (value) => value === "" || /^(https?:\/\/|\/(?!\/))/i.test(value);

export const webUrl = {
  type: String,
  default: "",
  trim: true,
  validate: {
    validator: isWebUrl,
    message: "{PATH} must start with http://, https:// or /",
  },
};
