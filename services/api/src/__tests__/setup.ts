import { setTestEnv as applyTestEnv } from "../config/index.js";

// In-memory MongoDB stub. Returns the same collection instance for the same name
// so inserts and queries see the same data.
type CollectionStore = Record<string, Record<string, any>>;

function hexObjectId() {
  // Produce a 24-char hex string that new ObjectId() accepts.
  let hex = "";
  for (let i = 0; i < 12; i++) {
    hex += Math.floor(Math.random() * 256).toString(16).padStart(2, "0");
  }
  return hex;
}

function makeCollection() {
  const store: CollectionStore = {};

  return {
    findOne: async (query: any) => {
      for (const entry of Object.values(store)) {
        if (matches(entry, query)) return entry;
      }
      return null;
    },
    insertOne: async (doc: any) => {
      const id = doc._id ?? hexObjectId();
      store[id] = { ...doc, _id: id };
      return { acknowledged: true, insertedId: id };
    },
    updateOne: async (query: any, update: any) => {
      for (const key of Object.keys(store)) {
        if (matches(store[key], query)) {
          Object.assign(store[key], update.$set ?? {});
          return { matchedCount: 1, modifiedCount: 1, upsertedId: null };
        }
      }
      return { matchedCount: 0, modifiedCount: 0, upsertedId: null };
    },
    updateMany: async (query: any, update: any) => {
      let count = 0;
      for (const key of Object.keys(store)) {
        if (matches(store[key], query)) {
          Object.assign(store[key], update.$set ?? {});
          count++;
        }
      }
      return { matchedCount: count, modifiedCount: count };
    },
    deleteOne: async (query: any) => {
      for (const key of Object.keys(store)) {
        if (matches(store[key], query)) {
          delete store[key];
          return { deletedCount: 1 };
        }
      }
      return { deletedCount: 0 };
    },
    countDocuments: async (query: any) => {
      let count = 0;
      for (const entry of Object.values(store)) {
        if (matches(entry, query)) count++;
      }
      return count;
    },
    find: (query: any) => {
      const results: any[] = [];
      for (const entry of Object.values(store)) {
        if (matches(entry, query)) results.push(entry);
      }
      return {
        sort: (_: any) => ({
          skip: (_: number) => ({
            limit: (_: number) => ({
              toArray: async () => results.slice(0, Number(_)),
            }),
          }),
        }),
      };
    },
  };
}

const collections = new Map<string, ReturnType<typeof makeCollection>>();

function getCollection(name: string) {
  if (!collections.has(name)) {
    collections.set(name, makeCollection());
  }
  return collections.get(name)!;
}

export const mockDb = {
  collection: getCollection,
};

// Compare two values, treating BSON ObjectId-like objects and hex strings by value.
function objectIdEquals(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a == null || b == null) return false;
  const toId = (v: unknown) => {
    if (typeof v === "string") return v;
    if (typeof v === "object" && typeof (v as any).toHexString === "function") return (v as any).toHexString();
    if (typeof v === "object" && typeof (v as any).toString === "function") return (v as any).toString();
    return String(v);
  };
  return toId(a) === toId(b);
}

// Read a dotted path such as "members.id" from a stored document.
function getPath(entry: any, path: string): unknown {
  return path.split(".").reduce((value: any, key: string) => {
    if (value == null) return undefined;
    if (Array.isArray(value)) {
      return value.map((item) => item?.[key]);
    }
    return value[key];
  }, entry);
}

// Apply objectId-aware comparison in every query method.
function matches(entry: any, query: any): boolean {
  for (const key of Object.keys(query)) {
    if (key === "$or") {
      const clauses = query.$or as any[];
      if (!clauses.some((clause) => matches(entry, clause))) return false;
      continue;
    }
    const value = getPath(entry, key);
    const expected = query[key];
    if (Array.isArray(value) && !Array.isArray(expected)) {
      if (!value.some((item) => item === expected || objectIdEquals(item, expected))) {
        return false;
      }
      continue;
    }
    if (value !== expected && !objectIdEquals(value, expected)) {
      return false;
    }
  }
  return true;
}

// Reset all collections between test suites.
export function resetMockDb() {
  collections.clear();
}

export function setTestEnv(env: any) {
  applyTestEnv(env);
}

export const testConfig = {
  mongodbUri: "mongodb://127.0.0.1:27017/trustlens",
  jwtAccessSecret: "test-access-secret-at-least-32-chars!!",
  jwtRefreshSecret: "test-refresh-secret-at-least-32-chars!!",
  jwtAccessTtlSeconds: 900,
  jwtRefreshTtlDays: 7,
  apiPort: 3000,
  apiHost: "127.0.0.1",
  nodeEnv: "test",
  rateLimitMax: 100,
  rateLimitWindowMs: 60000,
  bodySizeLimit: 1048576,
  maxFileSizeBytes: 5242880,
  logLevel: "info",
};
