import './loadEnv.js';
import { dbPath } from './db.js';
import { resetAndSeed } from './seedData.js';

await resetAndSeed();
console.log(`SQLite database seeded at ${dbPath}`);
