/* Requests, photo preparation and form pieces used by the admin screens. */
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { api, ApiError } from "../api";
import type { AdminCopy } from "./copy";

export const SIGNED_OUT = "admin-signed-out";

export async function adminApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  try {
    return await api<T>(`/api/admin/${path}`, {
      // Access answers an expired session with a redirect (or 401 for XHR)
      redirect: "manual",
      ...init,
      headers: { "x-requested-with": "XMLHttpRequest", ...(init.headers as Record<string, string>) },
    });
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403))
      window.dispatchEvent(new CustomEvent(SIGNED_OUT, { detail: error.code }));
    throw error;
  }
}

export const send = <T,>(method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown) =>
  adminApi<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });

export function errorText(t: AdminCopy, error: unknown) {
  if (!(error instanceof ApiError)) return t.errors.other;
  if (error.code === "invalid") return t.errors.invalid(String(error.details.field));
  const known = t.errors[error.code as keyof AdminCopy["errors"]];
  return typeof known === "string" ? known : t.errors.other;
}

/** Shrinks a phone photo to at most 1600px and re-encodes it before upload. */
export async function prepareImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const encode = (type: string) => new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.85));
  let blob = await encode("image/webp");
  // Safari cannot write WebP: fall back to JPEG
  if (blob?.type !== "image/webp") blob = await encode("image/jpeg");
  if (!blob) throw new Error("encoding failed");
  return blob;
}

export const uploadImage = async (file: File) => {
  let blob: Blob;
  try {
    blob = await prepareImage(file);
  } catch {
    throw new ApiError(415, { error: "unsupported_image" });
  }
  return adminApi<{ url: string }>("uploads", { method: "POST", body: blob, headers: { "content-type": blob.type } });
};

/* ----------------------------- money fields ------------------------------ */
export const toDollars = (cents: number) => (cents / 100).toString();

/** "12,5" or "12.50" or "١٢٫٥" → 1250; null when not an amount */
export function toCents(value: string): number | null {
  const latin = value
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[٫,]/g, ".")
    .trim();
  if (!/^\d+(\.\d{1,2})?$/.test(latin)) return null;
  return Math.round(Number(latin) * 100);
}

/* ------------------------------ form pieces ------------------------------ */
export const inputClass =
  "w-full min-w-0 border border-line/20 bg-page px-3 py-2.5 font-sans text-[14px] outline-none transition-colors focus:border-ink dark:bg-surface dark:focus:border-accent";

export function Label({ text, children, className = "" }: { text: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block font-sans text-[11px] font-semibold text-ink/60">{text}</span>
      {children}
    </label>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "outline" | "danger" };

export function Button({ variant = "outline", className = "", type = "button", ...props }: ButtonProps) {
  const styles = {
    primary: "bg-ink text-page hover:bg-accent dark:text-contrast lux-fill border-ink",
    outline: "border-line/25 hover:border-ink hover:bg-ink hover:text-page",
    danger: "border-line/25 text-accent hover:border-accent hover:bg-accent hover:text-contrast",
  }[variant];
  return (
    <button
      type={type}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-full border px-4 font-sans text-[12px] font-semibold transition-colors disabled:cursor-wait disabled:opacity-50 ${styles} ${className}`}
      {...props}
    />
  );
}

export const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`border border-line/12 bg-page p-5 dark:border-accent/20 dark:bg-surface ${className}`}>{children}</div>
);

export const Message = ({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "error" }) => (
  <p role={tone === "error" ? "alert" : "status"} className={`font-sans text-[13px] ${tone === "error" ? "font-semibold text-accent" : "text-ink/60"}`}>
    {children}
  </p>
);
