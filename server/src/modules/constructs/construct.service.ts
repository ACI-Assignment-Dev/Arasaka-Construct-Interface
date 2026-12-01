import { Construct } from './construct.model';

export function findVisibleConstructs(clearance: number) {
    return Construct.find({ clearanceLevel: { $lte: clearance } }).sort({ name: 1, _id: 1 }).select('-__v').lean();
}

export function findVisibleConstructById(id: string, clearance: number) {
    return Construct.findOne({ _id: id, clearanceLevel: { $lte: clearance } }).select('-__v').lean();
}
