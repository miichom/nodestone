import Bottleneck from "bottleneck";
import consola from "consola";
import { parseHTML } from "linkedom/worker";
import pc from "picocolors";
import { runtime } from "std-env";
import * as z from "zod";
import pkg from "../package.json" with { type: "json" };
import type {
  ClientOptions,
  InferItem,
  InferPaginated,
  InferSchema,
  Result,
} from "./types";

const limiter = new Bottleneck({ maxConcurrent: 10, minTime: 50 });

export class Client {
  readonly #logger = consola.withTag(pkg.name);
  readonly #options: ClientOptions;

  /**
   * Initializes a new instance of the Nodestone client.
   * @param {ClientOptions} [options] Default request configuration overrides.
   */
  constructor(options: ClientOptions = {}) {
    this.#options = options;
  }

  public async req(
    path: string,
    params: Record<string, unknown> = {},
    options: ClientOptions = {}
  ): Promise<Result<Document>> {
    const {
      locale = "na",
      fetch: request = fetch,
      signal,
      tag,
      timeout = 10_000,
      verbose = false,
    } = { ...this.#options, ...options };

    const endpoint = `https://${locale}.finalfantasyxiv.com/lodestone/`;
    const uri = new URL(path.replace(/^\//, ""), endpoint);
    uri.search = new URLSearchParams(
      Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)]))
    ).toString();

    // Intentionally restricted to ensure correct telemetry and identification.
    // If users need custom headers, they can supply a wrapped fetch client via options.fetch.
    const headers = {
      "User-Agent": `Mozilla/5.0 (Android 16; Mobile; rv:147.0) Gecko/147.0 Firefox/147.0 (${[
        `+${runtime}`,
        typeof tag === "string" && tag.trim() ? tag.trim() : undefined,
        `${pkg.name.split("/")[1]}/${pkg.version}`,
        `+${pkg.homepage}`,
      ]
        .filter(Boolean)
        .join("; ")})`,
    };

    return limiter.schedule(async (): Promise<Result<Document>> => {
      const marks = { start: `^${uri.pathname}`, end: `$${uri.pathname}` };

      try {
        /* v8 ignore if -- @preserve */
        if (verbose) {
          this.#logger.info(`${pc.bgWhite(" GET ")} ${pc.dim(uri.toString())}`);
        }

        performance.mark(marks.start);
        const res = await request(uri, {
          headers,
          signal: AbortSignal.any([
            AbortSignal.timeout(timeout),
            ...(signal ? [signal] : []),
          ]),
        });

        performance.mark(marks.end);
        const measure = performance.measure(
          uri.pathname,
          ...Object.values(marks)
        );

        /* v8 ignore if -- @preserve */
        if (verbose) {
          const statusText = res.statusText ? ` ${res.statusText}` : "";
          const status = `${res.status}${statusText}`;
          const route = `${pc.dim(">")} ${pc.cyan(uri.pathname)}${pc.dim(uri.search)}`;
          const badge = (res.ok ? pc.bgGreen : pc.bgRed)(
            pc.black(` ${status} `)
          );

          (res.ok ? this.#logger.success : this.#logger.fail)(
            `${pc.dim(`(${measure.duration.toFixed(0)}ms)`)} ${badge} ${route}`
          );
        }

        if (!res.ok) {
          return {
            ok: false,
            error: {
              type: "http",
              status: res.status,
              statusText: res.statusText,
              url: uri.toString(),
            },
          };
        }

        return {
          ok: true,
          data: parseHTML(await res.text()).document,
        };
      } catch (error) {
        if (error instanceof DOMException && error.name === "TimeoutError") {
          return { ok: false, error: { type: "timeout", timeout } };
        }

        if (error instanceof DOMException && error.name === "AbortError") {
          return { ok: false, error: { type: "aborted" } };
        }

        return {
          ok: false,
          error: {
            type: "network",
            message: error instanceof Error ? error.message : String(error),
            cause: error,
          },
        };
      } finally {
        performance.clearMeasures(uri.pathname);
        for (const mark of Object.values(marks)) {
          performance.clearMarks(mark);
        }
      }
    });
  }

  #extract<T extends z.ZodType>(dom: Document | Element, schema: T): unknown {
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
        const value = this.#extract(dom, unwrapped as z.ZodType);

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
            .map((node) => this.#extract(node, inner as z.ZodType))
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
          .map(([key, value]) => [key, this.#extract(dom, value as z.ZodType)])
          .filter(
            ([_, value]) =>
              value !== undefined && (!Array.isArray(value) || value.length > 0)
          );

        return entries.length > 0 ? Object.fromEntries(entries) : undefined;
      }
    }

    throw new TypeError(
      `${schema.type} is unsupported or does not contain metadata. If you believe this is an error, please report it at ${pkg.bugs}.`
    );
  }

  public parse<T extends z.ZodType>(
    dom: Document | Element,
    schema: InferSchema<T>
  ): Result<z.infer<T>> {
    const resolved =
      schema instanceof z.ZodType ? schema : z.fromJSONSchema(schema);

    const raw = this.#extract(dom, resolved);
    const parsed = resolved.safeParse(raw);

    if (!parsed.success) {
      return {
        ok: false,
        error: { type: "parse", issues: parsed.error.issues },
      };
    }

    return { ok: true, data: parsed.data as z.infer<T> };
  }

  public paginate<
    T extends
      | z.ZodArray<z.ZodType>
      | z.ZodType<{ total?: number; items: unknown[] }>,
  >(
    path: string,
    schema: InferSchema<T>,
    params: { page?: number } & Record<string, unknown> = {},
    options: ClientOptions = {}
  ) {
    const page = params.page ?? 1;
    const state = {
      page,
      pages: { ...this.#options, ...options }.pages ?? 20,
      total: undefined as number | undefined,
    };

    async function* generator(self: Client) {
      const collected: InferItem<T>[] = [];
      for (let i = state.page; state.page <= state.pages; state.page++) {
        const res = await self.req(
          path,
          { ...params, page: state.page },
          options
        );

        if (!res.ok) {
          const failure = { ok: false, error: res.error };
          yield failure;
          return failure;
        }

        const parsed = self.parse(res.data, schema);
        if (!parsed.ok) {
          const failure = { ok: false, error: parsed.error };
          yield failure;
          return failure;
        }

        const data = parsed.data as
          | InferItem<T>[]
          | { total?: number; items: InferItem<T>[] };

        const entries = Array.isArray(data) ? data : data.items;
        if (!Array.isArray(entries) || entries.length === 0) break;

        if (
          typeof data === "object" &&
          data !== null &&
          !Array.isArray(data) &&
          "total" in data &&
          typeof data.total === "number" &&
          i === page
        ) {
          state.total = data.total;
          const per = path.includes("achievement") ? 50 : 20;
          const calculated = Math.ceil(data.total / per);
          state.pages =
            options.pages !== undefined
              ? Math.min(options.pages, calculated)
              : calculated;
        }

        yield { ok: true, data: entries };
        collected.push(...entries);

        if (state.total !== undefined && collected.length >= state.total) break;
      }

      return { ok: true, data: collected };
    }

    const instance = generator(this) as unknown as InferPaginated<T>;
    Object.defineProperties(instance, {
      page: {
        get: () => state.page,
        /* v8 ignore next -- @preserve */
        set: (n: number) => (state.page = n),
        enumerable: true,
      },
      pages: {
        get: () => state.pages,
        /* v8 ignore next -- @preserve */
        set: (n: number) => (state.pages = n),
        enumerable: true,
      },
      total: {
        get: () => state.total,
        /* v8 ignore next -- @preserve */
        set: (n: number) => (state.total = n),
        enumerable: true,
      },
    });

    instance.all = async (): Promise<Result<InferItem<T>[]>> => {
      const stream = this.paginate(path, schema, {}, options);
      const items: InferItem<T>[] = [];

      try {
        for await (const res of stream) items.push(...(res.ok ? res.data : []));
        return { ok: true, data: items };
      } catch (error) {
        return {
          ok: false,
          error: {
            type: "network",
            message: error instanceof Error ? error.message : String(error),
            cause: error,
          },
        };
      }
    };

    return instance;
  }
}
