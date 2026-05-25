import { StockIn } from "../models/stockIn.js";
import { SparePart } from "../models/Spare_Part.js";
import { calculateStockInUpdate, ensurePositiveValue } from "../utils/inventoryAdjustments.js";

export const getStockIn = async (req, res) => {
    try {
        const stockIns = await StockIn.find().populate('sparePart');
        res.json(stockIns);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

export const getStockInById = async (req, res) => {
    try {
        const { id } = req.params;
        const stockIn = await StockIn.findById(id).populate('sparePart');
        if (!stockIn) {
            return res.status(404).json({ message: "Stock In record not found" });
        }
        res.json(stockIn);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

export const createStockIn = async (req, res) => {
    try {
        const { sparePart, quantity, date } = req.body;
        
        if (!sparePart || !quantity) {
            return res.status(400).json({ message: "Please provide required fields" });
        }
        
        // Check if spare part exists
        const part = await SparePart.findById(sparePart);
        if (!part) {
            return res.status(404).json({ message: "Spare part not found" });
        }

        const parsedQuantity = ensurePositiveValue(quantity);
        
        const stockIn = new StockIn({ sparePart, quantity: parsedQuantity, date });
        await stockIn.save();
        
        // Update spare part quantity
        part.quantity += parsedQuantity;
        await part.save();
        
        res.status(201).json(stockIn);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

export const updateStockIn = async (req, res) => {
    try {
        const { id } = req.params;
        const { sparePart, quantity, date } = req.body;
        
        const stockIn = await StockIn.findById(id);
        if (!stockIn) {
            return res.status(404).json({ message: "Stock In record not found" });
        }
        
        const oldPart = await SparePart.findById(stockIn.sparePart);
        if (!oldPart) {
            return res.status(404).json({ message: "Original spare part not found" });
        }

        const targetPartId = sparePart || stockIn.sparePart;
        const nextPart = String(targetPartId) === String(stockIn.sparePart)
            ? oldPart
            : await SparePart.findById(targetPartId);

        if (!nextPart) {
            return res.status(404).json({ message: "Spare part not found" });
        }

        const adjustment = calculateStockInUpdate({
            currentPartId: stockIn.sparePart,
            nextPartId: targetPartId,
            currentPartQuantity: oldPart.quantity,
            nextPartQuantity: nextPart.quantity,
            previousRecordQuantity: stockIn.quantity,
            requestedQuantity: quantity || stockIn.quantity,
        });
        
        // Update stock in record
        stockIn.sparePart = targetPartId;
        stockIn.quantity = adjustment.requestedQuantity;
        stockIn.date = date || stockIn.date;
        await stockIn.save();
        
        oldPart.quantity = adjustment.currentPartFinalQuantity;
        await oldPart.save();

        if (!adjustment.samePart) {
            nextPart.quantity = adjustment.nextPartFinalQuantity;
            await nextPart.save();
        }
        
        res.json(stockIn);
    } catch (error) {
        console.error(error);
        if (error.message === "Spare part not found" || error.message === "Original spare part not found") {
            return res.status(404).json({ message: error.message });
        }
        if (error.message === "Inventory state is inconsistent for this stock-in update" || error.message.includes("quantity must be")) {
            return res.status(400).json({ message: error.message });
        }
        res.status(500).json({ message: "Server error" });
    }
};

export const deleteStockIn = async (req, res) => {
    try {
        const { id } = req.params;
        const stockIn = await StockIn.findByIdAndDelete(id);
        
        if (!stockIn) {
            return res.status(404).json({ message: "Stock In record not found" });
        }
        
        // Reverse quantity from spare part
        const part = await SparePart.findById(stockIn.sparePart);
        if (part) {
            part.quantity -= stockIn.quantity;
            await part.save();
        }
        
        res.json({ message: "Stock In record deleted successfully", stockIn });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};
