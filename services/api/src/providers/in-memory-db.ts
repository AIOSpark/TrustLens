/**
 * In-memory MongoDB-compatible store.
 *
 * Used when MONGODB_URI is missing or empty, so the server can start locally
 * without an external database. Not for production. Shares the same interface
 * as the real MongoDB provider where the app uses it.
 *
 * Collections are isolated per name. Each collection is a Map<string, T>
 * keyed by the document's _id (string form).
 */

import { ObjectId } from "mongodb";

type Doc<T = Record<string, unknown>> = T & { _id: string };

class InMemoryCollection<T extends Record<string, unknown> = Record<string, unknown>> {
  private store = new Map<string, Doc<T>>();

  async findOne(filter: Partial<Doc<T>>): Promise<Doc<T> | null> {
    for (const doc of this.store.values()) {
      if (this.matches(doc, filter)) return doc;
    }
    return null;
  }

  async insertOne(doc: Partial<Doc<T>>): Promise<{ acknowledged: true; insertedId: string }> {
    const id = (doc._id as string) ?? (new ObjectId()).toHexString();
    const value: Doc<T> = { ...doc, _id: id } as Doc<T>;
    this.store.set(id, value);
    return { acknowledged: true, insertedId: id };
  }

  async updateOne(
    filter: Partial<Doc<T>>,
    update: { $set?: Partial<Doc<T>> }
  ): Promise<{ matchedCount: number; modifiedCount: number; upsertedId: null }> {
    let matched = 0;
    let modified = 0;
    for (const doc of this.store.values()) {
      if (this.matches(doc, filter)) {
        matched++;
        if (update.$set) {
          Object.assign(doc, update.$set);
          modified++;
        }
      }
    }
    return { matchedCount: matched, modifiedCount: modified, upsertedId: null };
  }

  async updateMany(
    filter: Partial<Doc<T>>,
    update: { $set?: Partial<Doc<T>> }
  ): Promise<{ matchedCount: number; modifiedCount: number }> {
    let matched = 0;
    let modified = 0;
    for (const doc of this.store.values()) {
      if (this.matches(doc, filter)) {
        matched++;
        if (update.$set) {
          Object.assign(doc, update.$set);
          modified++;
        }
      }
    }
    return { matchedCount: matched, modifiedCount: modified };
  }

  async deleteOne(filter: Partial<Doc<T>>): Promise<{ deletedCount: number }> {
    for (const [id, doc] of this.store.entries()) {
      if (this.matches(doc, filter)) {
        this.store.delete(id);
        return { deletedCount: 1 };
      }
    }
    return { deletedCount: 0 };
  }

  async countDocuments(filter: Partial<Doc<T>>): Promise<number> {
    let count = 0;
    for (const doc of this.store.values()) {
      if (this.matches(doc, filter)) count++;
    }
    return count;
  }

  find(filter: Partial<Doc<T>>): InMemoryFindCursor<Doc<T>> {
    const results: Doc<T>[] = [];
    for (const doc of this.store.values()) {
      if (this.matches(doc, filter)) results.push(doc);
    }
    return new InMemoryFindCursor(results);
  }

  private matches(doc: Doc<T>, filter: Partial<Doc<T>>): boolean {
    for (const key of Object.keys(filter)) {
      if (key === "$or") {
        const clauses = (filter as Record<string, unknown>).$or as Array<
          Record<string, unknown>
        >;
        if (
          !clauses.some((clause) =>
            this.matches(doc, clause as Partial<Doc<T>>)
          )
        ) {
          return false;
        }
        continue;
      }
      const value = getPath(doc, key);
      const expected = (filter as Record<string, unknown>)[key];
      if (Array.isArray(value) && !Array.isArray(expected)) {
        if (
          !value.some(
            (item) => item === expected || objectIdValueEquals(item, expected)
          )
        ) {
          return false;
        }
        continue;
      }
      if (value !== expected && !objectIdValueEquals(value, expected)) {
        return false;
      }
    }
    return true;
  }
}

class InMemoryFindCursor<T extends Doc> {
  constructor(private results: T[]) {}

  sort(_options: Record<string, -1 | 1>): InMemoryFindCursor<T> {
    // Sort by the first keyed option, default createdAt desc
    const key = Object.keys(_options)[0] ?? "createdAt";
    const order = _options[key] ?? -1;
    this.results = [...this.results].sort((a, b) => {
      const av = a[key as keyof T];
      const bv = b[key as keyof T];
      if (av === bv) return 0;
      if (typeof av === "number" && typeof bv === "number") {
        return order === 1 ? av - bv : bv - av;
      }
      if (av instanceof Date && bv instanceof Date) {
        return order === 1 ? av.getTime() - bv.getTime() : bv.getTime() - av.getTime();
      }
      const as = String(av);
      const bs = String(bv);
      return order === 1 ? as.localeCompare(bs) : bs.localeCompare(as);
    });
    return this;
  }

  skip(n: number): InMemoryFindCursor<T> {
    this.results = this.results.slice(n);
    return this;
  }

  limit(n: number): InMemoryFindCursor<T> {
    this.results = this.results.slice(0, n);
    return this;
  }

  async toArray(): Promise<T[]> {
    return this.results;
  }
}

function getPath(doc: unknown, path: string): unknown {
  return path.split(".").reduce((value: any, key: string) => {
    if (value == null) return undefined;
    if (Array.isArray(value)) return value.map((item) => item?.[key]);
    return value[key];
  }, doc);
}

function objectIdValueEquals(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a == null || b == null) return false;
  const toId = (v: unknown) => {
    if (typeof v === "string") return v;
    if (typeof v === "object" && typeof (v as any).toHexString === "function") {
      return (v as any).toHexString();
    }
    if (typeof v === "object" && typeof (v as any).toString === "function") {
      return (v as any).toString();
    }
    return String(v);
  };
  return toId(a) === toId(b);
}

export class InMemoryDatabase {
  private collections = new Map<string, InMemoryCollection>();

  collection<T extends Record<string, unknown> = Record<string, unknown>>(
    name: string
  ): InMemoryCollection<T> {
    if (!this.collections.has(name)) {
      this.collections.set(name, new InMemoryCollection<T>());
    }
    return this.collections.get(name)! as InMemoryCollection<T>;
  }

  async clear(): Promise<void> {
    this.collections.clear();
  }
}

/**
 * Create an InMemoryDatabase and expose it through the same facade the app uses.
 * This lets the rest of the app use `db.collection(name)` regardless of backend.
 */
export function createInMemoryDb(): {
  collection: (name: string) => InMemoryCollection;
  ObjectId: typeof ObjectId;
} {
  const db = new InMemoryDatabase();
  return {
    collection: (name: string) => db.collection(name),
    ObjectId,
  };
}
