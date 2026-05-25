import { SparePart } from "../models/Spare_Part.js";

export const getSpareParts = async (req, res) => {
    try {
        const spareParts = await SparePart.find();
        res.json(spareParts);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

export const getSparePartById = async (req, res) => {
    try {
        const { id } = req.params;
        const sparePart = await SparePart.findById(id);
        if (!sparePart) {
            return res.status(404).json({ message: "Spare part not found" });
        }
        res.json(sparePart);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

export const createSparePart = async (req, res) => {
    try {
        const { name, description, price, quantity, supplier } = req.body;
        
        if (!name || !price || !quantity) {
            return res.status(400).json({ message: "Please provide required fields" });
        }
        
        const sparePart = new SparePart({ name, description, price, quantity, supplier });
        await sparePart.save();
        res.status(201).json(sparePart);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

export const updateSparePart = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, price, quantity, supplier } = req.body;
        const sparePart = await SparePart.findByIdAndUpdate(
            id, 
            { name, description, price, quantity, supplier }, 
            { new: true, runValidators: true }
        );
        if (!sparePart) {
            return res.status(404).json({ message: "Spare part not found" });
        }
        res.json(sparePart);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

export const deleteSparePart = async (req, res) => {
    try {
        const { id } = req.params;
        const sparePart = await SparePart.findByIdAndDelete(id);
        if (!sparePart) {
            return res.status(404).json({ message: "Spare part not found" });
        }
        res.json({ message: "Spare part deleted successfully", sparePart });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};