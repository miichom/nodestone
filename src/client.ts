import { consola, type LogLevel, LogLevels } from "consola";
import { parseHTML } from "linkedom/worker";
import { type FetchOptions, ofetch } from "ofetch";
import pc from "picocolors";
import { runtime } from "std-env";
import * as z from "zod";
import pkg from "../package.json" with { type: "json" };

declare module "zod" {
  interface GlobalMeta {
    selector: string;
    attribute?: string;
  }
}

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
  locale?: "de" | "eu" | "fr" | "jp" | "na";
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
    options?: Partial<ClientOptions<T, P, Q>>,
  ): Promise<z.output<T> | null>;
  create: <
    T extends z.ZodType,
    P extends Record<string, unknown> = never,
    Q extends Record<string, unknown> = never,
  >(
    route: string | ((params: P) => string),
    globalOptions?: ClientOptions<T, P, Q>,
  ) => $Client<T, P, Q>;
  raw: (
    request: RequestInfo<P, Q>,
    options?: Partial<ClientOptions<T, P, Q>>,
  ) => Promise<Document | null>;
  registry: { schema?: InferSchema<T>; query?: z.ZodType<InferSchema<Q>> };
}

export function createClient<
  T extends z.ZodType,
  P extends Record<string, unknown> = never,
  Q extends Record<string, unknown> = never,
>(globalOptions?: ClientOptions<T, P, Q>): $Client<T, P, Q> {
  const { query, schema, route } = globalOptions ?? {};

  const $fetch = async (
    request: RequestInfo<P, Q>,
    options: Partial<ClientOptions<T, P, Q>> = {},
  ): Promise<Document | null> => {
    const { dev = false, locale = "na", ...fetchOptions } = options;

    const logger = consola.withTag(pkg.name);
    logger.level =
      typeof dev === "boolean"
        ? dev
          ? LogLevels.verbose
          : LogLevels.info
        : dev;

    const isObject = request !== null && typeof request === "object";
    const pathname =
      isObject && "params" in request && typeof route === "function"
        ? route(request.params as P)
        : isObject
          ? ""
          : String(request ?? "");

    return ofetch<Document, "text">(pathname.trim().replace(/^\/+/, ""), {
      ...fetchOptions,
      method: "get",
      baseURL: `https://${locale}.finalfantasyxiv.com/lodestone/`,
      headers: {
        "User-Agent": `Mozilla/5.0 (Android 16; Mobile; rv:147.0) Gecko/147.0 Firefox/147.0 (+${runtime}; ${pkg.name.split("/")[1]}/${pkg.version}; +${pkg.homepage})`,
      },
      query: query?.parse(
        isObject && "query" in request ? request.query : undefined,
      ),
      parseResponse: (html) => parseHTML(html).document,
      onRequest: ({ request, options }) => {
        const path = request.toString().replace(/^\//, "").split("?")[0];
        const url = new URL(path, options.baseURL);
        logger.verbose(
          `${pc.bgWhiteBright(` ${options.method} `)} ${pc.whiteBright(url.toString())}`,
        );
      },
      onRequestError: (ctx) => logger.trace(ctx),
      onResponse: ({ request, response }) => {
        const uri = new URL(response.url || request.toString());
        logger.verbose(
          `${(response.ok ? pc.bgGreen : pc.bgRed)(
            pc.black(` ${response.status} `),
          )} ${pc.whiteBright(uri.toString().split("?")[0])}${pc.dim(uri.search)}`,
        );
      },
      onResponseError: (ctx) => logger.trace(ctx),
    }) as unknown as Document;
  };

  const $extract = <T extends z.ZodType>(
    dom: Document | Element,
    schema: T,
  ): unknown => {
    const meta = z.globalRegistry.get(schema);

    if (
      meta?.selector &&
      schema.type !== "array" &&
      schema.type !== "object" &&
      schema.type !== "record"
    ) {
      const node = dom.querySelector(meta.selector as string);
      if (!node) return undefined;

      const raw = meta.attribute
        ? node.getAttribute(String(meta.attribute))?.trim()
        : node.textContent?.trim();

      return raw ?? undefined;
    }

    switch (schema.type) {
      case "nullable":
      case "optional":
      case "default": {
        const unwrapped = (schema as unknown as z.ZodOptional).unwrap();
        const value = $extract(dom, unwrapped as z.ZodType);

        if (value !== undefined) return value;
        if (schema.type === "nullable") return null;
        if (schema instanceof z.ZodDefault) return schema.def.defaultValue;
        return undefined;
      }
      case "array": {
        if (!meta?.selector) return undefined;
        const nodes = Array.from(dom.querySelectorAll(meta.selector as string));
        const inner = (schema as unknown as z.ZodArray).unwrap();
        const def = inner._zod.def;

        if (def.type === "object" || def.type === "optional") {
          return nodes
            .map((node) => $extract(node, inner as z.ZodType))
            .filter((value) => value !== undefined);
        }

        return nodes
          .map((node) => {
            const value = meta.attribute
              ? node.getAttribute(String(meta.attribute))
              : node.textContent;

            return value !== null && value !== undefined
              ? value.trim()
              : undefined;
          })
          .filter((value) => value !== undefined);
      }
      case "object": {
        const entries = Object.entries((schema as unknown as z.ZodObject).shape)
          .map(([key, value]) => [key, $extract(dom, value as z.ZodType)])
          .filter(
            ([_, value]) =>
              value !== undefined &&
              (!Array.isArray(value) || value.length > 0),
          );

        return entries.length > 0 ? Object.fromEntries(entries) : undefined;
      }
    }

    throw new TypeError(
      `${schema.type} is unsupported or does not contain metadata. If you believe this is an error, please report it at ${pkg.bugs}.`,
    );
  };

  const $client = (async (request, options = {}) => {
    const dom = await $fetch(request, options);
    if (!dom || !schema) return dom;

    const resolved =
      schema instanceof z.ZodType ? schema : z.fromJSONSchema(schema);
    const parsed = resolved.safeParse($extract(dom, resolved));

    if (!parsed.success) consola.warn(parsed.error);
    return (parsed.data as T) ?? null;
  }) as $Client<T, P, Q>;

  $client.create = <
    T extends z.ZodType,
    P extends Record<string, unknown> = never,
    Q extends Record<string, unknown> = never,
  >(
    route: string | ((params: P) => string),
    customGlobalOptions?: ClientOptions<T, P, Q>,
  ) =>
    createClient(Object.assign({ route }, globalOptions, customGlobalOptions));

  $client.raw = $fetch;

  $client.registry = { query, schema };

  return $client;
}

export const nodestone = createClient();
