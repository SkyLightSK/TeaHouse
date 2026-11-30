import "dotenv/config";
import { createServer } from "./app.js";

const port = Number(process.env.PORT ?? 2567);

await createServer().listen(port);
console.log(`[teahouse] listening on :${port}`);
