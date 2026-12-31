export const hmacSha256Bytes = async (
  signingKey: string,
  text: string,
): Promise<Uint8Array> => {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(signingKey),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(
    await crypto.subtle.sign("HMAC", key, encoder.encode(text)),
  );
};

export const hmacSha256Hex = async (
  signingKey: string,
  text: string,
): Promise<string> => {
  const bytes = await hmacSha256Bytes(signingKey, text);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
};
