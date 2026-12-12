import authorizeRoles from "./roleMiddleware.js";

const requireAdmin = authorizeRoles("ADMIN");

export default requireAdmin;
