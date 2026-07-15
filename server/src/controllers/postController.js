const mongoose = require("mongoose");
const Post = require("../models/Post");

exports.getPosts = async (req, res, next) => {
    try {
        const search = req.query.search || "";

        const posts = await Post.find({
            status: "published",
            $or: [
                { title: { $regex: search, $options: "i" } },
                { content: { $regex: search, $options: "i" } },
                { category: { $regex: search, $options: "i" } }
            ]
        })
            .populate("author", "name")
            .sort({ createdAt: -1 });

        res.json(posts);
    } catch (error) {
        next(error);
    }
};

exports.getPostById = async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid post ID" });
        }

        const post = await Post.findOne({
            _id: req.params.id,
            status: "published"
        }).populate("author", "name");

        if (!post) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        res.json(post);
    } catch (error) {
        next(error);
    }
};

exports.getMyPosts = async (req, res, next) => {
    try {
        const posts = await Post.find({
            author: req.user.id
        }).sort({ createdAt: -1 });

        res.json(posts);
    } catch (error) {
        next(error);
    }
};

exports.createPost = async (req, res, next) => {
    try {
        const { title, content, category, status } = req.body;

        if (!title || !content) {
            return res.status(400).json({
                message: "Title and content are required"
            });
        }

        const post = await Post.create({
            title,
            content,
            category,
            status: status || "published",
            author: req.user.id
        });

        const populatedPost = await post.populate("author", "name");

        res.status(201).json(populatedPost);
    } catch (error) {
        next(error);
    }
};

exports.updatePost = async (req, res, next) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        const isOwner = post.author.toString() === req.user.id;
        const isAdmin = req.user.role === "admin";

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                message: "You cannot update this post"
            });
        }

        const allowedFields = ["title", "content", "category", "status"];

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                post[field] = req.body[field];
            }
        }

        await post.save();

        const updatedPost = await post.populate("author", "name");

        res.json(updatedPost);
    } catch (error) {
        next(error);
    }
};

exports.deletePost = async (req, res, next) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        const isOwner = post.author.toString() === req.user.id;
        const isAdmin = req.user.role === "admin";

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                message: "You cannot delete this post"
            });
        }

        await post.deleteOne();

        res.json({
            message: "Post deleted successfully"
        });
    } catch (error) {
        next(error);
    }
};