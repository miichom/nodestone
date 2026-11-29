import type * as z from "zod";
import { Client } from "../client";
import { entries, member, params, profile } from "../schemas/freecompany";
import type { ClientOptions, InferPaginated } from "../types";

type ProfileInstance = z.output<typeof profile> & {
  readonly members: InferPaginated<typeof member>;
};

export class FreeCompany {
  readonly #client: Client;

  constructor(clientOrOptions?: Omit<Client, keyof Client> | ClientOptions) {
    this.#client =
      clientOrOptions instanceof Client
        ? clientOrOptions
        : new Client(clientOrOptions);
  }

  public async get(
    id: string | number,
    options?: ClientOptions
  ): Promise<ProfileInstance> {
    const res = await this.#client.req(`/freecompany/${id}`, {}, options);
    if (!res.ok) throw res.error;

    const parsed = this.#client.parse(res.data, profile);
    if (!parsed.ok) throw parsed.error;

    return Object.defineProperty(parsed.data, "members", {
      value: () => {
        return this.#client.paginate(
          `/freecompany/${id}/member`,
          member,
          {},
          options
        );
      },
      enumerable: false,
    }) as ProfileInstance;
  }

  public async search(query: z.input<typeof params>, options?: ClientOptions) {
    const iter = this.#client.paginate(
      "/freecompany",
      entries,
      params.parse(query),
      options
    );

    return iter;
  }
}