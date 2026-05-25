import User from "../models/User.js";
import tokenGenerater from "../utils/tokenGenerater.js";

const buildAuthResponse = (user) => ({
    token: tokenGenerater(user),
    user: {
        id: user._id,
        username: user.username,
        email: user.email
    }
});

export const Register = async (req, res) => {
    try {
        const { username, password } = req.body;
        const email = req.body.email?.trim().toLowerCase();
        
        if (!username || !email || !password) {
            return res.status(400).json({ message: "Please provide all required fields" });
        }
        
        let user = await User.findOne({ email });
        if (user) {
            return res.status(400).json({ message: "User already exists" });
        }
        
        user = new User({ username, email, password });
        await user.save();
        
        res.status(201).json({
            ...buildAuthResponse(user),
            message: "User registered successfully"
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

export const Login = async (req, res) => {
    try {
        const { password } = req.body;
        const email = req.body.email?.trim().toLowerCase();
        
        if (!email || !password) {
            return res.status(400).json({ message: "Please provide email and password" });
        }
        
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ message: "Invalid credentials" });
        }
        const isMatch = await user.matchPassword(password);
        if (!isMatch) {
            return res.status(401).json({ message: "Invalid credentials" });
        }
        res.json({
            ...buildAuthResponse(user),
            message: "Login successful"
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ message: "Please provide your current and new password" });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({ message: "New password must be at least 6 characters long" });
        }

        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const isMatch = await user.matchPassword(currentPassword);
        if (!isMatch) {
            return res.status(401).json({ message: "Current password is incorrect" });
        }

        user.password = newPassword;
        await user.save();

        res.json({ message: "Password updated successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};
