import { z } from "zod";

export const operationId = z.uuid().toLowerCase();

export const revision = z.number().int().positive();
