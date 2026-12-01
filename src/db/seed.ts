import { ensureDbInitialized, db } from './index';
import { stages, testCatalog, userStats } from './schema';
import { count } from 'drizzle-orm';

function main() {
  ensureDbInitialized();
  const stageCount = db.select({ value: count() }).from(stages).get();
  const testCount = db.select({ value: count() }).from(testCatalog).get();
  const stats = db.select().from(userStats).get();
  console.log(`Database initialized: ${stageCount?.value ?? 0} stages & ${testCount?.value ?? 0} standardized tests seeded.`);
  console.log('User profile:', {
    detectedCefr: stats?.detectedCefr,
    xp: stats?.xp,
    gems: stats?.gems,
    hearts: stats?.hearts,
  });
}

main();
