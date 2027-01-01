import "server-only";
import { blobStore } from "@/server/blobStore";
import type { Archive } from "./service";

export const archive = blobStore<Archive>("avvisi/iscrizioni.json", () => ({ subscribers: {}, lastAlert: {} }));
