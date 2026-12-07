import { clearanceFor, type ConstructInput, type PublicUser } from '@aci/shared';
import { Construct } from './construct.model';

export function findVisibleConstructs(clearance: number) {
    return Construct.find({ clearanceLevel: { $lte: clearance } }).sort({ name: 1, _id: 1 }).select('-__v').lean();
}

export function findVisibleConstructById(id: string, clearance: number) {
    return Construct.findOne({ _id: id, clearanceLevel: { $lte: clearance } }).select('-__v').lean();
}

export async function insertConstruct(input: ConstructInput, creator: PublicUser) {
    const construct = new Construct({ ...input, createdBy: creator._id });

    const clearance = clearanceFor(creator.role);
    if (input.clearanceLevel === undefined) {
        construct.invalidate('clearanceLevel', 'Required');
    } else if (Number(input.clearanceLevel) > clearance) {
        construct.invalidate('clearanceLevel', `Can't be above your clearance (${clearance})`);
    }

    await construct.save();
    return construct.toObject({ versionKey: false });
}