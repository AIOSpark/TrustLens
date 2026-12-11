import { MongoClient, Db, Collection, ObjectId } from "mongodb";
import { config } from "../config/index.js";
import { createInMemoryDb } from "./in-memory-db.js";

let client: MongoClient | null = null;
let dbInstance: Db | null = null;
let inMemoryInstance: ReturnType<typeof createInMemoryDb> | null = null;

function useInMemory(): boolean {
  const uri = config.mongodbUri;
  return !uri || uri.trim().length === 0 || uri === "mongodb://127.0.0.1:27017/trustlens";
}

export async function connect(): Promise<Db> {
  if (dbInstance) return dbInstance;

  if (useInMemory()) {
    if (!inMemoryInstance) {
      inMemoryInstance = createInMemoryDb();
    }
    console.log(`[trustlens-db] Using in-memory database (no MONGODB_URI)`);
    dbInstance = inMemoryInstance as unknown as Db;
    return dbInstance;
  }

  client = new MongoClient(config.mongodbUri);
  await client.connect();
  dbInstance = client.db();
  console.log(`[trustlens-db] Connected to MongoDB at ${config.mongodbUri}`);
  return dbInstance;
}

export function getDb(): Db {
  if (dbInstance) return dbInstance;
  if (inMemoryInstance) return inMemoryInstance as unknown as Db;
  if (useInMemory()) {
    inMemoryInstance = createInMemoryDb();
    return inMemoryInstance as unknown as Db;
  }
  throw new Error("Database not connected. Call connect() first.");
}

export { getDb as db };

export type { Db, Collection, ObjectId };

