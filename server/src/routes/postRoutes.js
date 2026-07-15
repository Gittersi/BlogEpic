const express = require("express");
const router = express.Router();

const protect = require("../middleware/auth");
const {
    getPosts,
    getPostById,
    getMyPosts,
    createPost,
    updatePost,
    deletePost
} = require("../controllers/postController");

router.get("/", getPosts);
router.get("/mine", protect, getMyPosts);
router.get("/:id", getPostById);

router.post("/", protect, createPost);
router.put("/:id", protect, updatePost);
router.delete("/:id", protect, deletePost);

module.exports = router;