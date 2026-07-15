require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const postRoutes = require("./routes/postRoutes");

if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing");
}

const app = express();

app.use(helmet());

app.use(
    cors({
        origin: process.env.CLIENT_URL || "http://localhost:5173"
    })
);

app.use(express.json({ limit: "1mb" }));

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 50,
    message: {
        message: "Too many authentication attempts"
    }
});

app.get("/", (req, res) => {
    res.json({ message: "Blog API is running" });
});

app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/posts", postRoutes);

app.use((error, req, res, next) => {
    console.error(error);

    res.status(error.statusCode || 500).json({
        message: error.message || "Server error"
    });
});

const PORT = process.env.PORT || 5000;

connectDB()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    })
    .catch((error) => {
        console.error("Database connection failed:", error.message);
        process.exit(1);
    });