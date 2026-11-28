const express = require("express");
const ctrl = require("../controllers/reviewController");
const { verifyToken, allowRoles } = require("../middleware/auth");
const router = express.Router();

router.get("/doctor/:doctorId", ctrl.doListForDoctor);
router.get("/mine", verifyToken, allowRoles("Patient"), ctrl.doListMine);
router.post("/", verifyToken, allowRoles("Patient"), ctrl.doSave);
router.post("/:id/helpful", verifyToken, ctrl.doToggleHelpful);
router.delete("/:id", verifyToken, allowRoles("Patient", "Admin"), ctrl.doDelete);

module.exports = router;
