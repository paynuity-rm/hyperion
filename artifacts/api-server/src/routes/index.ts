import { Router, type IRouter } from "express";
import healthRouter from "./health";
import gateRouter from "./gate";
import authRouter from "./auth";
import usersRouter from "./users";
import settingsRouter from "./settings";
import portfolioRouter from "./portfolio";
import drilldownRouter from "./drilldown";
import reportsRouter from "./reports";

const router: IRouter = Router();

router.use(healthRouter);
router.use(gateRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(settingsRouter);
router.use(portfolioRouter);
router.use(drilldownRouter);
router.use(reportsRouter);

export default router;
