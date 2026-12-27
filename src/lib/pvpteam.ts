import * as z from "zod";
import { nodestone } from "../client";
import type { NumberResolvable } from "../types";

const $pvpteam = nodestone.create(
  ({ id }: { id: NumberResolvable }) => `/pvpteam/${id}`,
  {
    schema: z.object({
      name: z.string().meta({ selector: "h2.entry__pvpteam__name--team" }),
      server: z.object({
        region: z.string().meta({ selector: "p.entry__pvpteam__name--dc" }),
      }),
      crest: z.array(z.url()).meta({
        selector: "div.entry__pvpteam__crest img:not([class])",
        attribute: "src",
      }),
      formed_at: z
        .preprocess((val: string) => {
          const match = val.match(/ldst_strftime\((\d+)/);
          return match ? parseInt(match[1], 10) * 1000 : val;
        }, z.coerce.date())
        .meta({
          selector: "p.entry__pvpteam__data--formed > script",
          pattern: /ldst_strftime\((\d+)/.source,
        }),
      members: z
        .array(
          z.object({
            id: z
              .preprocess((val: string) => {
                return val.match(/(\d+)/)?.[0].trim() ?? val.trim();
              }, z.string())
              .meta({
                selector: "a.cf-member-list",
                attribute: "href",
                pattern: /(\d+)/.source,
              }),
            name: z.string().meta({ selector: "p.entry__name" }),
            avatar: z.url().meta({
              selector: "div.entry__chara__face > img",
              attribute: "src",
            }),
            server: z
              .preprocess(
                (val: string) => {
                  const match = val.match(/^(?<world>.+?)\s*\[(?<dc>.*?)\]$/);
                  return match?.groups as { world: string; dc: string };
                },
                z.object({ world: z.string(), dc: z.string() })
              )
              .meta({
                selector: "p.entry__world",
                pattern: /^(?<world>.+?)\s*\[(?<dc>.*?)\]$/.source,
              }),
            rank: z
              .object({
                name: z.string().meta({
                  selector:
                    "ul.entry__pvpteam__member__info > li:not(:has(i.list__ic__class)):first-of-type > span",
                }),
                icon: z.url().meta({
                  selector:
                    "ul.entry__pvpteam__member__info > li:not(:has(i.list__ic__class)):first-of-type > img",
                  attribute: "src",
                }),
              })
              .nullable()
              .default(null),
            matches: z.coerce.number().default(0).meta({
              selector:
                "ul.entry__pvpteam__member__info > li:not(:has(i.list__ic__class)):last-of-type > span",
            }),
          })
        )
        .meta({ selector: "div.pvpteam__member > div.entry" }),
    }),
  }
);

const region = {
  Japan: "_region_1",
  "North America": "_region_2",
  Europe: "_region_3",
  Oceania: "_region_4",
} as const;

const order = {
  "PVP team formation date (newest to oldest)": 1,
  "PVP team formation date (oldest to newest)": 2,
  "Team name (A to Z)": 3,
  "Team name (Z to A)": 4,
} as const;

export const pvpteam = Object.assign($pvpteam, {
  search: nodestone.create("/pvpteam", {
    query: z.object({
      q: z.string(),
      dcname: z
        .preprocess((key: keyof typeof region) => region[key], z.enum(region))
        .optional(),
      cf_public: z.stringbool().optional(),
      order: z
        .preprocess((key: keyof typeof order) => order[key], z.enum(order))
        .optional(),
      page: z.number().min(1).optional(),
    }),
    schema: z.strictObject({
      total: z
        .preprocess((val: string) => {
          return val.match(/(\d+)/)?.[1].trim() ?? val.trim();
        }, z.coerce.number())
        .meta({ selector: "div.parts__fraction", pattern: /(\d+)/.source }),
      items: z
        .array(
          z.object({
            id: z
              .preprocess((val: string) => {
                const pattern = /lodestone\/pvpteam\/(\d+)\//;
                return val.match(pattern)?.[1].trim() ?? val.trim();
              }, z.string())
              .meta({
                selector: "a.entry__block",
                attribute: "href",
                pattern: /lodestone\/pvpteam\/(\d+)\//.source,
              }),
            name: z.string().meta({ selector: "p.entry__name" }),
            server: z.object({
              region: z.string().meta({ selector: "p.entry__world" }),
            }),
            crest: z.array(z.url()).meta({
              selector: "div.entry__freecompany__crest__image > img",
              attribute: "src",
            }),
          })
        )
        .meta({ selector: "div.pvpteams > div" }),
    }),
  }),
});
