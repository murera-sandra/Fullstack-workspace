import mongoose  from "mongoose";
const stockOutSchema = new mongoose.Schema({
    sparePart: { type: mongoose.Schema.Types.ObjectId, ref: 'SparePart', required: true },
    quantity: { type: Number, required: true },
    unitPlace:{type: Number, required: true},
    totalPrice: { type: Number, required: true },

    date: { type: Date, default: Date.now },
    sparePartId: { type: mongoose.Schema.Types.ObjectId, ref: 'SparePart', required: true },
    userId:{type:mongoose.Schema.Types.ObjectId,ref :'User', required:true}
}, { timestamps: true });

export const StockOut = mongoose.model("StockOut", stockOutSchema);
