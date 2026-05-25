import mongoose from  "mongoose";

const stockInSchema = new mongoose.Schema({
    sparePart: { type: mongoose.Schema.Types.ObjectId, ref: 'SparePart', required: true },
    quantity: { type: Number, required: true },
    date: { type: Date, default: Date.now }
}, { timestamps: true });

export const StockIn = mongoose.model("StockIn", stockInSchema);
