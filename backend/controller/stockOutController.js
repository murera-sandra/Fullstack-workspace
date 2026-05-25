import { StockOut } from "../models/stockOut.js";
import { SparePart } from "../models/Spare_Part.js";
import { calculateStockOutUpdate, ensurePositiveValue } from "../utils/inventoryAdjustments.js";

export const getStockOut = async (req, res) => {
    try {
        const stockOuts = await StockOut.find()
            .populate('sparePart')
            .populate('userId');
        res.json(stockOuts);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

export const getStockOutById = async (req, res) => {
    try {
        const { id } = req.params;
        const stockOut = await StockOut.findById(id)
            .populate('sparePart')
            .populate('userId');
        if (!stockOut) {
            return res.status(404).json({ message: "Stock Out record not found" });
        }
        res.json(stockOut);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

export const createStockOut = async (req, res) => {
    try {
        const { sparePart, quantity, unitPlace } = req.body;
        
        if (!sparePart || !quantity || !unitPlace) {
            return res.status(400).json({ message: "Please provide required fields" });
        }
        
        // Check if spare part exists
        const part = await SparePart.findById(sparePart);
        if (!part) {
            return res.status(404).json({ message: "Spare part not found" });
        }
        
        // Check if quantity is available
        if (part.quantity < quantity) {
            return res.status(400).json({ message: "Insufficient stock" });
        }

        const parsedQuantity = ensurePositiveValue(quantity);
        const parsedUnitPrice = ensurePositiveValue(unitPlace, "unitPlace");
        
        const totalPrice = part.price * parsedQuantity;
        
        const stockOut = new StockOut({
            sparePart,
            quantity: parsedQuantity,
            unitPlace: parsedUnitPrice,
            totalPrice,
            userId: req.user.id,
            sparePartId: sparePart,
            date: new Date()
        });
        
        await stockOut.save();
        
        // Update spare part quantity
        part.quantity -= parsedQuantity;
        await part.save();
        
        res.status(201).json(stockOut);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

export const updateStockOut = async (req, res) => {
    try {
        const { id } = req.params;
        const { sparePart, quantity, unitPlace } = req.body;
        
        const stockOut = await StockOut.findById(id);
        if (!stockOut) {
            return res.status(404).json({ message: "Stock Out record not found" });
        }
        
        const oldPart = await SparePart.findById(stockOut.sparePart);
        if (!oldPart) {
            return res.status(404).json({ message: "Original spare part not found" });
        }

        const targetPartId = sparePart || stockOut.sparePart;
        const nextPart = String(targetPartId) === String(stockOut.sparePart)
            ? oldPart
            : await SparePart.findById(targetPartId);
        
        if (!nextPart) {
            return res.status(404).json({ message: "Spare part not found" });
        }

        const adjustment = calculateStockOutUpdate({
            currentPartId: stockOut.sparePart,
            nextPartId: targetPartId,
            currentPartQuantity: oldPart.quantity,
            nextPartQuantity: nextPart.quantity,
            previousRecordQuantity: stockOut.quantity,
            requestedQuantity: quantity || stockOut.quantity,
        });
        const parsedUnitPrice = unitPlace ? ensurePositiveValue(unitPlace, "unitPlace") : stockOut.unitPlace;
        
        // Update stock out record
        stockOut.sparePart = targetPartId;
        stockOut.quantity = adjustment.requestedQuantity;
        stockOut.unitPlace = parsedUnitPrice;
        stockOut.userId = req.user.id || stockOut.userId;
        stockOut.totalPrice = nextPart.price * adjustment.requestedQuantity;
        await stockOut.save();
        
        oldPart.quantity = adjustment.currentPartFinalQuantity;
        await oldPart.save();

        if (!adjustment.samePart) {
            nextPart.quantity = adjustment.nextPartFinalQuantity;
            await nextPart.save();
        }
        
        res.json(stockOut);
    } catch (error) {
        console.error(error);
        if (error.message === "Spare part not found" || error.message === "Original spare part not found") {
            return res.status(404).json({ message: error.message });
        }
        if (error.message === "Insufficient stock" || error.message.includes("must be")) {
            return res.status(400).json({ message: error.message });
        }
        res.status(500).json({ message: "Server error" });
    }
};

export const deleteStockOut = async (req, res) => {
    try {
        const { id } = req.params;
        const stockOut = await StockOut.findByIdAndDelete(id);
        
        if (!stockOut) {
            return res.status(404).json({ message: "Stock Out record not found" });
        }
        
        // Reverse quantity to spare part
        const part = await SparePart.findById(stockOut.sparePart);
        if (part) {
            part.quantity += stockOut.quantity;
            await part.save();
        }
        
        res.json({ message: "Stock Out record deleted successfully", stockOut });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

export const getDailyStockOutReport = async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const dailyReport = await StockOut.find({
            date: {
                $gte: today,
                $lt: tomorrow
            }
        }).populate('sparePart').populate('userId');
        
        const totalValue = dailyReport.reduce((sum, item) => sum + item.totalPrice, 0);
        
        res.json({
            date: today.toISOString().split('T')[0],
            totalItems: dailyReport.length,
            totalValue,
            items: dailyReport
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

export const getDailyStockStatusReport = async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const spareParts = await SparePart.find();
        
        const report = spareParts.map(part => ({
            _id: part._id,
            name: part.name,
            currentQuantity: part.quantity,
            price: part.price,
            totalValue: part.quantity * part.price,
            supplier: part.supplier
        }));
        
        const totalValue = report.reduce((sum, item) => sum + item.totalValue, 0);
        
        res.json({
            date: today.toISOString().split('T')[0],
            totalItems: report.length,
            totalValue,
            items: report
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};
