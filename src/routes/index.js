import express from "express";
import authRouter from "./auth.js";
import tagsRouter from "./tags.js";
import questionsRouter from "./questions.js";
import answersRouter from "./answers.js";

const router = express.Router();

router.use("/auth", authRouter);
router.use("/questions", questionsRouter);
router.use("/answers", answersRouter);
router.use("/tags", tagsRouter);

export default router;
