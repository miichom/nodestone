import type * as z from "zod";

export interface ClientOptions {
  /** Custom `fetch` implementation (e.g. for testing, proxies, or custom middleware). */
  fetch?: typeof fetch;

  /**
   * [The Lodestone](https://na.finalfantasyxiv.com/lodestone) region localization.
   * @default "na"
   */
  locale?: "de" | "eu" | "fr" | "jp" | "na";

  /**
   * Max pages to fetch for paginated requests.
   * @default 20
   */
  pages?: number;

  /** Signal to cancel in-flight HTTP requests and active streams. */
  signal?: AbortSignal;

  /**
   * Custom app identifier appended to the `User-Agent` header for telemetry.
   * @example "HonoAPI/1.0.0"
   */
  tag?: string;

  /**
   * Request timeout in milliseconds.
   * @default 10_000
   */
  timeout?: number;

  /**
   * Enable verbose logging for debugging.
   * @default false
   */
  verbose?: boolean;
}

export type InferSchema<T extends z.ZodType> =
  | T
  | z.core.ZodStandardJSONSchemaPayload<T>;

export type InferItem<T> =
  z.infer<T> extends { items: (infer U)[] }
    ? U
    : z.infer<T> extends readonly unknown[]
      ? z.infer<T>[number]
      : unknown;

export type InferPaginated<T> = {
  all: () => Promise<Result<InferItem<T>[]>>;
  page: number;
  pages: number;
  total: number | undefined;
} & AsyncGenerator<Result<InferItem<T>[]>, Result<InferItem<T>[]>>;

export type ClientError =
  | { type: "network"; message: string; cause?: unknown }
  | { type: "http"; status: number; statusText: string; url: string }
  | { type: "timeout"; timeout: number }
  | { type: "aborted" }
  | { type: "parse"; issues: z.core.$ZodIssue[] };

export type Result<T, E = ClientError> =
  | { ok: true; data: T }
  | { ok: false; error: E };
