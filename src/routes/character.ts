import type * as z from "zod";
import { Client } from "../client";
import {
  achievement,
  class_job,
  emote,
  entries,
  equipment,
  faceaccessory,
  minion,
  mount,
  params,
  profile,
} from "../schemas/character";
import type { ClientOptions, InferPaginated } from "../types";

const columns = {
  achievement,
  class_job,
  emote,
  equipment,
  faceaccessory,
  minion,
  mount,
} as const;

type ProfileInstance = z.output<typeof profile> & {
  readonly achievements: InferPaginated<(typeof columns)["achievement"]>;
  classjobs: () => Promise<z.output<(typeof columns)["class_job"]>>;
  emotes: () => Promise<z.output<(typeof columns)["emote"]>>;
  facewear: () => Promise<z.output<(typeof columns)["faceaccessory"]>>;
  gearset: () => Promise<z.output<(typeof columns)["equipment"]>[]>;
  minions: () => Promise<z.output<(typeof columns)["minion"]>>;
  mounts: () => Promise<z.output<(typeof columns)["mount"]>>;
};

export class Character {
  readonly #client: Client;

  constructor(clientOrOptions?: Omit<Client, keyof Client> | ClientOptions) {
    this.#client =
      clientOrOptions instanceof Client
        ? clientOrOptions
        : new Client(clientOrOptions);
  }

  async #column<K extends keyof typeof columns>(
    id: string | number,
    key: K,
    options?: ClientOptions
  ): Promise<z.output<(typeof columns)[K]>> {
    const res = await this.#client.req(`/character/${id}/${key}`, {}, options);
    if (!res.ok) throw res.error;

    const parsed = this.#client.parse(res.data, columns[key]);
    if (!parsed.ok) throw parsed.error;

    return parsed.data as z.output<(typeof columns)[K]>;
  }

  public async get(
    id: string | number,
    options?: ClientOptions
  ): Promise<ProfileInstance> {
    const res = await this.#client.req(`/character/${id}`, {}, options);
    if (!res.ok) throw res.error;

    const parsed = this.#client.parse(res.data, profile);
    if (!parsed.ok) throw parsed.error;

    return Object.defineProperties(parsed.data, {
      achievements: {
        get: () => {
          return this.#client.paginate(
            `/character/${id}/achievement`,
            columns.achievement,
            {},
            options
          );
        },
        enumerable: false,
      },
      classjobs: {
        value: () => this.#column(id, "class_job", options),
        enumerable: false,
      },
      emotes: {
        value: () => this.#column(id, "emote", options),
        enumerable: false,
      },
      facewear: {
        value: () => this.#column(id, "faceaccessory", options),
        enumerable: false,
      },
      gearset: {
        value: async () => {
          const items: z.output<(typeof columns)["equipment"]>[] = [];

          for (let i = 0; i <= 13; i++) {
            if (i === 5) continue;

            const path = `/character/${id}/equipment/${i}`;
            const res = await this.#client.req(path, {}, options);
            if (!res.ok) throw res.error;

            const parsed = this.#client.parse(res.data, columns.equipment);
            if (!parsed.ok) throw parsed.error;
            items.push(parsed.data);
          }

          return items;
        },
        enumerable: false,
      },
      minions: {
        value: () => this.#column(id, "minion", options),
        enumerable: false,
      },
      mounts: {
        value: () => this.#column(id, "mount", options),
        enumerable: false,
      },
    }) as ProfileInstance;
  }

  public async search(query: z.input<typeof params>, options?: ClientOptions) {
    const iter = this.#client.paginate(
      "/character",
      entries,
      params.parse(query),
      options
    );

    return iter;
  }
}