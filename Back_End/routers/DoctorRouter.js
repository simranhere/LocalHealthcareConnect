const express = require("express");
const ctrl = require("../controllers/doctorController");
const { verifyToken, allowRoles } = require("../middleware/auth");
const router = express.Router();

// public (read-only) — patients and visitors can browse doctors
router.get("/search", ctrl.doSearch);
router.get("/filters", ctrl.doGetFilters);
router.get("/details/:id", ctrl.doGetDetails);

// logged-in doctor manages own profile
router.get("/profile", verifyToken, allowRoles("Doctor"), ctrl.doGetMyProfile);
router.put("/profile", verifyToken, allowRoles("Doctor"), ctrl.doUpdateMyProfile);
router.get("/stats", verifyToken, allowRoles("Doctor"), ctrl.doGetMyStats);

module.exports = router;
