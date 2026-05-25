import './loadEnv.js';
import { createApp } from './app.js';
import { dbPath } from './db.js';
import { seedIfEmpty } from './seedData.js';

const port = Number(process.env.PORT || 4000);

await seedIfEmpty();

createApp().listen(port, () => {
  console.log(`LearnTrack API running on http://localhost:${port}`);
  console.log(`SQLite database: ${dbPath}`);
});
