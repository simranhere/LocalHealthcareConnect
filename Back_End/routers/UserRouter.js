const express = require("express");
const ctrl = require("../controllers/userController");
const { verifyToken } = require("../middleware/auth");
const router = express.Router();

router.post("/signup", ctrl.doSignup);
router.post("/login", ctrl.doLogin);
router.get("/me", verifyToken, ctrl.doGetMe);
router.put("/account", verifyToken, ctrl.doUpdateAccount);
router.put("/change-password", verifyToken, ctrl.doChangePassword);

module.exports = router;
