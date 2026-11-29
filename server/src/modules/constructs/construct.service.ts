import { Construct } from "./construct.model";


// Every construct, A–Z by name. _id breaks ties, so two constructs with the same name keep a fixed order.
export function findAllConstructs() {
    return Construct.find().sort({ name: 1, _id: 1 }).select('-__v').lean();
}

// One construct, or null if no construct has this id.
export function findConstructById(id: string) {
    return Construct.findById(id).select('-__v').lean();
}