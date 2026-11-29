import type * as z from "zod";
import { Client } from "../client";
import * as schema from "../schemas/linkshell";
import type { ClientOptions } from "../types";

export class Linkshell {
  readonly #client: Client;

  constructor(clientOrOptions?: Omit<Client, keyof Client> | ClientOptions) {
    this.#client =
      clientOrOptions instanceof Client
        ? clientOrOptions
        : new Client(clientOrOptions);
  }

  public async get(id: string | number, options?: ClientOptions) {
    const res = await this.#client.req(`/linkshell/${id}`, {}, options);
    if (!res.ok) throw res.error;

    const parsed = this.#client.parse(res.data, schema.profile);
    if (!parsed.ok) throw parsed.error;

    return parsed.data;
  }

  public async search(
    params: z.input<(typeof schema)["params"]>,
    options?: ClientOptions
  ) {
    const iter = this.#client.paginate(
      "/linkshell",
      schema.entries,
      schema.params.parse(params),
      options
    );

    return iter;
  }
}
