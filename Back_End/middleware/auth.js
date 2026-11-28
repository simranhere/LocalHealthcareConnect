const jwt = require("jsonwebtoken");
const UserModel = require("../models/model_user");

// Verifies "Authorization: Bearer <token>" and attaches req.user
async function verifyToken(req, resp, next) {
  const header = req.headers["authorization"];
  if (!header) return resp.status(401).json({ status: false, msg: "No token provided" });

  const parts = header.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer")
    return resp.status(401).json({ status: false, msg: "Invalid token format" });

  try {
    const decoded = jwt.verify(parts[1], process.env.SEC_KEY || "dev_secret_change_me");
    const user = await UserModel.findById(decoded.id).select("-password");
    if (!user) return resp.status(401).json({ status: false, msg: "User no longer exists" });
    if (!user.status) return resp.status(403).json({ status: false, msg: "Account is deactivated" });
    req.user = user;
    next();
  } catch (err) {
    return resp.status(401).json({ status: false, msg: "Invalid or expired token" });
  }
}

// Usage: allowRoles("Admin") or allowRoles("Patient", "Doctor")
function allowRoles(...roles) {
  return (req, resp, next) => {
    if (!req.user || !roles.includes(req.user.role))
      return resp.status(403).json({ status: false, msg: "Access denied for role " + (req.user && req.user.role) });
    next();
  };
}

module.exports = { verifyToken, allowRoles };
