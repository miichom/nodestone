import type { LogLevel } from "consola";
import type { FetchOptions } from "ofetch";
import type * as z from "zod";

declare module "zod" {
  interface GlobalMeta {
    selector: string;
    attribute?: string;
    pattern?: string;
  }
}

export enum Locale {
  "English (UK)" = "eu",
  "English (US)" = "na",
  Français = "fr",
  Deutsch = "de",
  日本語 = "jp",
}

export type NumberResolvable = string | number;

export type InferSchema<T> = T | z.core.ZodStandardJSONSchemaPayload<T>;

export type RequestInfo<P, Q> = [P | Q] extends [never]
  ? string
  : ([P] extends [never] ? unknown : { params: P }) &
      ([Q] extends [never] ? unknown : { query: Q });

export interface ClientOptions<
  T extends z.ZodType,
  P extends Record<string, unknown> = never,
  Q extends Record<string, unknown> = never,
> extends Omit<
    FetchOptions<"text", Document>,
    "baseURL" | "params" | "query" | "responseType"
  > {
  schema: InferSchema<T>;
  dev?: boolean | LogLevel;
  locale?: Locale | `${Locale}`;
  query?: z.ZodType<InferSchema<Q>>;
  route?: string | ((params: P) => string);
}

export interface $Client<
  T extends z.ZodType,
  P extends Record<string, unknown> = never,
  Q extends Record<string, unknown> = never,
> {
  (
    request: RequestInfo<P, Q>,
    options?: Partial<ClientOptions<T, P, Q>>
  ): Promise<z.output<T> | null>;
  create: <
    T extends z.ZodType,
    P extends Record<string, unknown> = never,
    Q extends Record<string, unknown> = never,
  >(
    route: string | ((params: P) => string),
    globalOptions?: ClientOptions<T, P, Q>
  ) => $Client<T, P, Q>;
  raw: (
    request: RequestInfo<P, Q>,
    options?: Partial<ClientOptions<T, P, Q>>
  ) => Promise<Document | null>;
  registry: { schema?: InferSchema<T>; query?: z.ZodType<InferSchema<Q>> };
}
