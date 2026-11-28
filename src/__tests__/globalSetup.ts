import { MongoMemoryReplSet } from "mongodb-memory-server";

/**
 * Spins up an ephemeral single-node MongoDB replica set for the whole test run.
 *
 * Why a replica set: `src/service/organation.service.ts` uses transactions
 * (`session.withTransaction`), which MongoDB only supports on a replica set
 * or mongos — a standalone server throws "Transaction numbers are only allowed
 * on a replica set member or mongos".
 *
 * The connection string is exposed via MONGODB_URL_TEST, which
 * src/__tests__/setup.ts picks up before any test file runs.
 */
let replSet: MongoMemoryReplSet | undefined;

export async function setup() {
  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, dbName: "hackjudge_test" },
  });

  process.env.MONGODB_URL_TEST = replSet.getUri("hackjudge_test");
}

export async function teardown() {
  await replSet?.stop();
  replSet = undefined;
}
