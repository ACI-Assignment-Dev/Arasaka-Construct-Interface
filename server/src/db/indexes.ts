import mongoose from 'mongoose';
import { User } from '../modules/users/user.model';

export async function initializeAuthIndexes() {
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database unavailable');
    await User.createIndexes();
    await db.collection('sessions').createIndex({ expires: 1 }, { expireAfterSeconds: 0 });
    await db.collection('auth_attempts').createIndex({ expire: -1 }, { expireAfterSeconds: 0 });
    await db.collection('auth_attempts').createIndex({ key: 1 }, { unique: true });
}
