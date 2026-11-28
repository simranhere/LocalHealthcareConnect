const express = require("express");
const ctrl = require("../controllers/adminController");
const { verifyToken, allowRoles } = require("../middleware/auth");
const router = express.Router();

router.use(verifyToken, allowRoles("Admin"));
router.get("/stats", ctrl.doStats);
router.get("/profile", ctrl.doGetProfile);
router.get("/users", ctrl.doListUsers);
router.patch("/users/:id/status", ctrl.doSetUserStatus);
router.delete("/users/:id", ctrl.doDeleteUser);
router.get("/doctors", ctrl.doListDoctors);
router.patch("/doctors/:id/verify", ctrl.doVerifyDoctor);
router.get("/reviews", ctrl.doListReviews);

module.exports = router;
