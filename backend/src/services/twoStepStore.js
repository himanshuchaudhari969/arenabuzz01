import { AdminTwoStep } from "../models/index.js";

// Reads and writes the two-step login record in MongoDB. Tests use a copy in memory instead.
const ID = { _id: "admin" };
const replace = (record) => AdminTwoStep.replaceOne(ID, record, { upsert: true });

export const twoStepStore = {
  get: () => AdminTwoStep.findOne(ID).lean(),
  savePending: (pendingSecret) => replace({ enabled: false, pendingSecret }),
  enable: ({ secret, lastStep, backupHashes }) => replace({ enabled: true, secret, lastStep, backupHashes }),
  disable: () => AdminTwoStep.deleteOne(ID),

  // Both are one database step, so two logins at the same moment cannot use the same code.
  async useStep(step) {
    const res = await AdminTwoStep.updateOne({ ...ID, lastStep: { $lt: step } }, { lastStep: step });
    return res.modifiedCount === 1;
  },
  async useBackupHash(hash) {
    const res = await AdminTwoStep.updateOne({ ...ID, backupHashes: hash }, { $pull: { backupHashes: hash } });
    return res.modifiedCount === 1;
  },
};
