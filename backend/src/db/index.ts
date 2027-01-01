import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = process.env.DATABASE_PATH || path.resolve(__dirname, '../../data/bolkhata.sqlite');
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new Database(dbPath);

// Enable WAL mode for high concurrent throughput & immediate disk sync
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const builtSchema = path.resolve(__dirname, 'schema.sql');
const schemaPath = fs.existsSync(builtSchema) ? builtSchema : path.resolve(__dirname, '../../src/db/schema.sql');
const schema = fs.readFileSync(schemaPath, 'utf-8');
db.exec(schema);

export default db;
