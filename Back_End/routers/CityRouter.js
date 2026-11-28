const express = require("express");
const ctrl = require("../controllers/cityController");
const { verifyToken, allowRoles } = require("../middleware/auth");
const router = express.Router();

router.get("/", ctrl.doList);
router.post("/", verifyToken, allowRoles("Admin"), ctrl.doCreate);
router.put("/:id", verifyToken, allowRoles("Admin"), ctrl.doUpdate);
router.delete("/:id", verifyToken, allowRoles("Admin"), ctrl.doDelete);

module.exports = router;
