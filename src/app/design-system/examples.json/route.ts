import { readFileSync } from "node:fs";
import { join } from "node:path";

export const dynamic = "force-static";

// Publish only these standalone demo files. Never accept filenames from the request.
export function GET() {
  const root = join(process.cwd(), "src/components/playground-examples");
  const files = ["Flights.tsx","Invoice.tsx","Appointments.tsx","Workload.tsx","Access.tsx","examples.module.css"];
  return Response.json(Object.fromEntries(files.map(file => [file, readFileSync(join(root, file), "utf8")])));
}
