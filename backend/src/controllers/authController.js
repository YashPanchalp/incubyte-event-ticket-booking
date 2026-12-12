import {
    registerUser,
    loginUser,
    logoutUser,
    getAuthProviders
} from "../services/authService.js";
import {
    sendMobileOtp,
    verifyMobileOtp
} from "../services/otpService.js";

const register = async (req, res, next) => {
    try {
        const user = await registerUser(req.body);

        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: user
        });
    } catch (error) {
        next(error);
    }
};

const login = async (req, res, next) => {
    try {
        const result = await loginUser(req.body);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

const logout = async (req, res, next) => {
    try {
        await logoutUser(req.user._id);

        return res.status(200).json({
            success: true,
            message: "Logged out successfully"
        });
    } catch (error) {
        next(error);
    }
};

const sendOtp = async (req, res, next) => {
    try {
        const result = await sendMobileOtp(req.body);

        return res.status(200).json({
            success: true,
            message: "OTP sent successfully",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

const verifyOtp = async (req, res, next) => {
    try {
        const result = await verifyMobileOtp(req.body);

        return res.status(200).json({
            success: true,
            message: "OTP verified successfully",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

const getProviders = async (req, res) => {
    return res.status(200).json({
        success: true,
        data: getAuthProviders()
    });
};

const getMe = async (req, res) => {
    return res.status(200).json({
        success: true,
        data: {
            id: req.user._id,
            name: req.user.name,
            ...(req.user.email ? { email: req.user.email } : {}),
            ...(req.user.phone ? { phone: req.user.phone } : {}),
            role: req.user.role
        }
    });
};

export {
    register,
    login,
    logout,
    sendOtp,
    verifyOtp,
    getProviders,
    getMe
};
