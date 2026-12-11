import { getDb } from "../../providers/mongodb.js";

export function collection() {
  return getDb();
}
