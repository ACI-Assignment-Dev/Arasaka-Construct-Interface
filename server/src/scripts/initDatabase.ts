import { connectToMongo, disconnectFromMongo } from '../db/mongo';
import { initializeAuthIndexes } from '../db/indexes';

try {
    await connectToMongo();
    await initializeAuthIndexes();
    console.log('[db] Authentication indexes ready');
} catch {
    console.error('[db] Could not initialize authentication indexes');
    process.exitCode = 1;
} finally {
    await disconnectFromMongo();
}
