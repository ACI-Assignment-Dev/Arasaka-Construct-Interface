import { clearanceFor, type ConstructInput, type PublicUser } from '@aci/shared';
import { Construct, type ConstructDocument } from './construct.model';

export function findVisibleConstructs(clearance: number) {
    return Construct.find({ clearanceLevel: { $lte: clearance } }).sort({ name: 1, _id: 1 }).select('-__v').lean();
}

export function findVisibleConstructById(id: string, clearance: number) {
    return Construct.findOne({ _id: id, clearanceLevel: { $lte: clearance } }).select('-__v').lean();
}

export async function insertConstruct(input: ConstructInput, creator: PublicUser) {
    const construct = new Construct({ createdBy: creator._id });
    applyInput(construct, input);

    // The schema's default clearance (3) is for the seed. A new construct needs one chosen.
    if (input.clearanceLevel == null) construct.invalidate('clearanceLevel', 'Required');
    limitClearance(construct, input, creator);

    await construct.save();
    return construct.toObject({ versionKey: false });
}

// Changes the fields sent and leaves the rest alone. Returns null when no construct has
// this id or it's above the editor's clearance, so both answer 404, the same as GET.
export async function updateVisibleConstruct(id: string, input: ConstructInput, editor: PublicUser) {
    const construct = await Construct.findOne({ _id: id, clearanceLevel: { $lte: clearanceFor(editor.role) } });
    if (!construct) return null;

    applyInput(construct, input);
    limitClearance(construct, input, editor);

    // save() runs every schema validator, the same ones as create. findByIdAndUpdate would skip
    // them unless given runValidators: true, and would answer a wrong type with a 500.
    await construct.save();
    return construct.toObject({ versionKey: false });
}

export async function deleteVisibleConstruct(id: string, clearance: number) {
    const { deletedCount } = await Construct.deleteOne({ _id: id, clearanceLevel: { $lte: clearance } });
    return deletedCount > 0;
}

// Copies the sent fields onto the construct. null makes a field blank: skills become an empty
// list, and any other field is removed, so a required one fails with "Required".
function applyInput(construct: ConstructDocument, input: ConstructInput) {
    for (const [field, value] of Object.entries(input)) {
        if (value !== null) construct.set(field, value);
        else construct.set(field, field === 'skills' ? [] : undefined);
    }
}

// No one can give a construct a clearance above their own, or they couldn't open it afterwards.
function limitClearance(construct: ConstructDocument, input: ConstructInput, user: PublicUser) {
    const clearance = clearanceFor(user.role);
    if (input.clearanceLevel != null && Number(input.clearanceLevel) > clearance) {
        construct.invalidate('clearanceLevel', `Can't be above your clearance (${clearance})`);
    }
}