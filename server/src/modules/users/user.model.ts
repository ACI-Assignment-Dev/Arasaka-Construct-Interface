import { Schema, model, type InferSchemaType } from 'mongoose';
import { ROLES } from '@aci/shared';

const userSchema = new Schema({
    username: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^[a-z0-9_.-]{3,32}$/ },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true, default: 'analyst' },
}, { timestamps: true });

export type UserRecord = InferSchemaType<typeof userSchema>;
export const User = model('User', userSchema);
