import Papa from "papaparse";
import { requestSchema, type Source } from "./research";

export const CSV_HEADERS = [
  "id",
  "text",
  "sourceType",
  "url",
  "category",
  "city",
  "collectedAt",
  "collectionNote",
];

export function parseSourceCsv(text: string): Source[] {
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.replace(/^\uFEFF/, "").trim(),
  });
  if (parsed.errors.length)
    throw new Error(`CSV could not be read: ${parsed.errors[0].message}`);
  const aliases: Record<string, string> = {
    id: "Source ID",
    text: "Short exact excerpt (remove PII)",
    sourceType: "Source type",
    url: "Public URL",
    category: "Category explicitly stated",
    city: "City explicitly stated",
    collectedAt: "Access date",
    collectionNote: "Permission note",
  };
  const records = parsed.data.map((row) =>
    Object.fromEntries(
      CSV_HEADERS.map((key) => [
        key,
        row[key] ||
          row[aliases[key]] ||
          (["category", "city"].includes(key) ? "Unknown" : ""),
      ]),
    ),
  );
  const result = requestSchema.safeParse({
    sources: records,
    permissionConfirmed: true,
  });
  if (!result.success)
    throw new Error(
      result.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("\n"),
    );
  return result.data.sources;
}
