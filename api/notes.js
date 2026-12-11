import * as db from "./_lib/db.js";
import { createHandler } from "./_lib/notes-handler.js";

// "Research a note": see api/_lib/notes-handler.js and api/_lib/research.js.
export const config = { api: { bodyParser: { sizeLimit: "16kb" } } };

export default createHandler({ db });
