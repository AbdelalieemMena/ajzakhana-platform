import express from "express";
import { createApp } from "./server/_core/app.js";

const app: ReturnType<typeof express> = createApp();
export default app;
