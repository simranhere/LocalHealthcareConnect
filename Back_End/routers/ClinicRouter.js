const express = require("express");
const ctrl = require("../controllers/clinicController");
const { verifyToken, allowRoles } = require("../middleware/auth");
const router = express.Router();

router.get("/", ctrl.doList);
router.get("/:id", ctrl.doGet);
router.post("/", verifyToken, allowRoles("Admin", "Doctor"), ctrl.doCreate);
router.put("/:id", verifyToken, allowRoles("Admin", "Doctor"), ctrl.doUpdate);
router.delete("/:id", verifyToken, allowRoles("Admin"), ctrl.doDelete);

module.exports = router;
