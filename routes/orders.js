const express = require("express");
const Order = require("../models/Order");
const { authenticateToken, isAdmin } = require("../middleware/auth");

const router = express.Router();

/**
 * CREATE ORDER
 */
router.post("/", authenticateToken, async (req, res) => {
  try {
    const { id, title, author, price, quantity, coverImage } = req.body;

    if (!id || !title || !price) {
      return res.status(400).json({ error: "Missing order details" });
    }

    const order = await Order.create({
      user_id: req.user.id,
      items: [
        {
          id,
          title,
          author: author || "",
          price,
          quantity: quantity || 1,
          coverImage: coverImage || ""
        }
      ],
      totalAmount: price,
      status: "completed"
    });

    res.json({ message: "Order placed", order });
  } catch (err) {
    console.error("Order create error:", err);
    res.status(500).json({ error: "Error creating order" });
  }
});

/**
 * USER ORDER HISTORY
 */
router.get("/", authenticateToken, async (req, res) => {
  try {
    const orders = await Order.find({ user_id: req.user.id })
      .sort({ createdAt: -1 });

    res.json({ orders });
  } catch (err) {
    console.error("Order fetch error:", err);
    res.status(500).json({ error: "Error fetching orders" });
  }
});

/**
 * ADMIN — GET ALL ORDERS
 */
router.get("/admin/all", authenticateToken, isAdmin, async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("user_id", "name email")
      .sort({ createdAt: -1 });

    res.json({ orders });
  } catch (err) {
    console.error("Admin order fetch error:", err);
    res.status(500).json({ error: "Error fetching all orders" });
  }
});

module.exports = router;
