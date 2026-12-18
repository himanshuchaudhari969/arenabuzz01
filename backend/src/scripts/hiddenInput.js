// Reads a password from the terminal without showing it.

const ENTER = new Set(["\r", "\n"]);
const CTRL_C = "\u0003";
const BACKSPACE = new Set(["\u007f", "\b"]);

// Applies typed characters to the text so far. Pure, so it can be tested.
export function applyKeys(text, chunk) {
  let value = text;
  for (const char of chunk) {
    if (ENTER.has(char)) return { value, done: true, cancelled: false };
    if (char === CTRL_C) return { value, done: true, cancelled: true };
    if (BACKSPACE.has(char)) value = value.slice(0, -1);
    else if (char >= " ") value += char;
  }
  return { value, done: false, cancelled: false };
}

export function askHidden(question) {
  const { stdin, stdout } = process;
  return new Promise((resolve, reject) => {
    let value = "";
    const onData = (chunk) => {
      const result = applyKeys(value, chunk);
      value = result.value;
      if (!result.done) return;
      stdin.off("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write("\n");
      if (result.cancelled) reject(new Error("Cancelled"));
      else resolve(value);
    };
    stdout.write(question);
    stdin.setEncoding("utf8");
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("data", onData);
  });
}
