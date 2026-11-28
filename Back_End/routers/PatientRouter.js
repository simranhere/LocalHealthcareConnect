const express = require("express");
const ctrl = require("../controllers/patientController");
const { verifyToken, allowRoles } = require("../middleware/auth");
const router = express.Router();

router.use(verifyToken, allowRoles("Patient"));
router.get("/profile", ctrl.doGetProfile);
router.put("/profile", ctrl.doUpdateProfile);
router.get("/stats", ctrl.doGetStats);

module.exports = router;
