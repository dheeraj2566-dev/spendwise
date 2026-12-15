import { Router } from "express";
import {
  createScheme,
  deleteScheme,
  getScheme,
  listSavedSchemes,
  listSchemes,
  saveScheme,
  unsaveScheme,
  updateScheme,
} from "../controllers/schemeController.js";
import { requireAdmin } from "../middleware/authenticate.js";

const router = Router();

router.get("/", listSchemes);
router.get("/saved", listSavedSchemes);
router.get("/:id", getScheme);
router.post("/:id/save", saveScheme);
router.delete("/:id/save", unsaveScheme);
router.post("/", requireAdmin, createScheme);
router.put("/:id", requireAdmin, updateScheme);
router.delete("/:id", requireAdmin, deleteScheme);

export default router;
