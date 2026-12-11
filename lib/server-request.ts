export class RequestError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export async function readRequestJson(request: Request, maximumBytes: number) {
  if (!request.headers.get("content-type")?.includes("application/json"))
    throw new RequestError("Send application/json.", 415);
  if (Number(request.headers.get("content-length")) > maximumBytes)
    throw new RequestError("The request is too large. Please shorten it.", 413);
  const reader = request.body?.getReader();
  if (!reader) throw new RequestError("Missing request body.", 400);
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > maximumBytes) {
      await reader.cancel();
      throw new RequestError(
        "The request is too large. Please shorten it.",
        413,
      );
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch {
    throw new RequestError("Invalid JSON body.", 400);
  }
}
