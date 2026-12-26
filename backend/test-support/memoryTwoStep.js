// The two-step login record without a database. Same functions as src/services/twoStepStore.js.
export function createMemoryTwoStep() {
  let record = null;
  return {
    get: async () => record && structuredClone(record),
    savePending: async (pendingSecret) => {
      record = { enabled: false, pendingSecret };
    },
    enable: async ({ secret, lastStep, backupHashes }) => {
      record = { enabled: true, secret, lastStep, backupHashes };
    },
    disable: async () => {
      record = null;
    },
    useStep: async (step) => {
      if (record.lastStep >= step) return false;
      record.lastStep = step;
      return true;
    },
    useBackupHash: async (hash) => {
      if (!record.backupHashes.includes(hash)) return false;
      record.backupHashes = record.backupHashes.filter((h) => h !== hash);
      return true;
    },
  };
}
