import crypto from "node:crypto";
import { HttpError } from "../utils/http.js";
import { findStep, fromBase32, setupLink, toBase32 } from "../utils/totp.js";
import { isAdminPassword } from "./authService.js";

// Two-step login: after the password, the admin types a 6-digit code from a phone app,
// or one of 8 backup codes if the phone is lost. It is off until the admin turns it on.

const BACKUP_CODE_COUNT = 8;
const WRONG_CODE = "Wrong code. Type the one your app shows now.";

export function createTwoStep(admin, store) {
  // The secret is saved encrypted, with a key made from JWT_SECRET: a copy of the database alone is useless.
  const encryptionKey = () =>
    Buffer.from(crypto.hkdfSync("sha256", admin.jwtSecret, "", "arenabuzz two-step login", 32));

  function encrypt(text) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
    const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
    return [iv, cipher.getAuthTag(), data].map((part) => part.toString("base64")).join(".");
  }

  function decrypt(saved) {
    try {
      const [iv, tag, data] = saved.split(".").map((part) => Buffer.from(part, "base64"));
      const decipher = crypto.createDecipheriv("aes-256-gcm", encryptionKey(), iv, { authTagLength: 16 });
      decipher.setAuthTag(tag);
      return decipher.update(data, undefined, "utf8") + decipher.final("utf8");
    } catch {
      throw new HttpError(503, "Two-step login must be set up again. Run: npm run reset-two-step");
    }
  }

  const newBackupCode = () => {
    const text = toBase32(crypto.randomBytes(10)).slice(0, 10);
    return `${text.slice(0, 5)}-${text.slice(5)}`;
  };
  const clean = (code) => code.replace(/[\s-]/g, "").toUpperCase();
  const hash = (code) => crypto.createHash("sha256").update(clean(code)).digest("hex");

  // True once for every right code: a used code is refused from then on.
  async function useCode(record, code) {
    const step = findStep(fromBase32(decrypt(record.secret)), clean(code));
    return step === null ? store.useBackupHash(hash(code)) : store.useStep(step);
  }

  // 403 and not 401: the admin panel logs out on a 401.
  async function checkPassword(password) {
    if (!(await isAdminPassword(admin, password))) throw new HttpError(403, "Wrong password");
  }

  return {
    // After the right password: true = let in, false = a code is needed first.
    async allowsLogin(code) {
      const record = await store.get();
      if (!record?.enabled) return true;
      if (!code) return false;
      if (!(await useCode(record, code))) throw new HttpError(401, WRONG_CODE);
      return true;
    },

    async status() {
      const record = await store.get();
      const enabled = Boolean(record?.enabled);
      return { enabled, backupCodesLeft: enabled ? record.backupHashes.length : 0 };
    },

    async setup(password) {
      await checkPassword(password);
      if ((await store.get())?.enabled) throw new HttpError(409, "Two-step login is already on");
      const secret = toBase32(crypto.randomBytes(20));
      await store.savePending(encrypt(secret));
      return { secret, link: setupLink(secret, admin.username) };
    },

    // The first code proves that the phone has the secret. Only then is two-step login on.
    async confirm(code) {
      const record = await store.get();
      if (!record?.pendingSecret) throw new HttpError(409, "Start the setup again");
      const secret = decrypt(record.pendingSecret);
      const lastStep = findStep(fromBase32(secret), clean(code));
      if (lastStep === null) throw new HttpError(400, WRONG_CODE);
      const backupCodes = Array.from({ length: BACKUP_CODE_COUNT }, newBackupCode);
      await store.enable({ secret: encrypt(secret), lastStep, backupHashes: backupCodes.map(hash) });
      return { backupCodes };
    },

    async disable(password, code) {
      await checkPassword(password);
      const record = await store.get();
      if (record?.enabled && !(await useCode(record, code))) throw new HttpError(400, WRONG_CODE);
      await store.disable();
    },
  };
}
