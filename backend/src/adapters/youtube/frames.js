import { spawn } from "node:child_process";

// Gets still frames from a YouTube live stream with two free tools:
// yt-dlp (finds the real video address) and ffmpeg (takes one picture from it).

function run(command, args) {
  return new Promise((resolve, reject) => {
    let child;
    try {
      child = spawn(command, args, { windowsHide: true });
    } catch (error) {
      reject(error);
      return;
    }
    const out = [];
    const err = [];
    child.stdout.on("data", (chunk) => out.push(chunk));
    child.stderr.on("data", (chunk) => err.push(chunk));
    child.on("error", (error) => {
      if (error.code === "ENOENT") {
        reject(new Error(`${command} is not installed. See ADAPTER.md, step 1.`));
      } else {
        reject(error);
      }
    });
    child.on("close", (code) => {
      if (code === 0) resolve(Buffer.concat(out));
      else reject(new Error(`${command} failed: ${Buffer.concat(err).toString().trim().slice(0, 300)}`));
    });
  });
}

// YouTube page link → direct video address. It stops working after a few hours; ask again then.
export async function getStreamUrl(youtubeUrl) {
  const out = await run("yt-dlp", ["-g", "-f", "best[height<=720]/best", youtubeUrl]);
  const url = out.toString().trim().split(/\r?\n/)[0];
  if (!url) throw new Error("yt-dlp gave no video address. Is the stream live?");
  return url;
}

/**
 * One PNG picture from the stream.
 * crop = { x, y, width, height } in pixels of the 720p video, or null for the full frame.
 * A cropped picture is made 2x bigger and grey, which helps OCR read small text.
 */
export function captureFrame(streamUrl, crop = null) {
  const filters = crop
    ? [`crop=${crop.width}:${crop.height}:${crop.x}:${crop.y}`, "scale=iw*2:-1", "format=gray"]
    : [];
  return run("ffmpeg", [
    "-loglevel", "error",
    "-i", streamUrl,
    "-frames:v", "1",
    ...(filters.length ? ["-vf", filters.join(",")] : []),
    "-f", "image2pipe",
    "-vcodec", "png",
    "-",
  ]);
}

// "x,y,width,height" → { x, y, width, height }
export function parseCrop(text) {
  if (!text) return null;
  const parts = String(text).split(",").map((part) => Number(part.trim()));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0)) {
    throw new Error('--crop must be four whole numbers: "x,y,width,height"');
  }
  const [x, y, width, height] = parts;
  if (width === 0 || height === 0) throw new Error("--crop width and height must be more than 0");
  return { x, y, width, height };
}
