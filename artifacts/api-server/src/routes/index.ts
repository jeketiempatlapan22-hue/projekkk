import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import playlistsRouter from "./playlists";
import tokensRouter from "./tokens";
import accessRouter from "./access";
import chatRouter from "./chat";
import moderatorsRouter from "./moderators";
import playerRouter from "./player";
import showsRouter from "./shows";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(playlistsRouter);
router.use(tokensRouter);
router.use(accessRouter);
router.use(chatRouter);
router.use(moderatorsRouter);
router.use(playerRouter);
router.use(showsRouter);

export default router;
