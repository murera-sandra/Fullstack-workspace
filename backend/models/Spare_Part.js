import mongoose  from "mongoose";

const sparePartSchema = new mongoose.Schema({
    name: { type: String, required: true },
    description: { type: String },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true },
    supplier: { type: String }
}, { timestamps: true });

export const SparePart = mongoose.model("SparePart", sparePartSchema);