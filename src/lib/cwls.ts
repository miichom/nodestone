import * as z from "zod";
import { nodestone } from "../client";

const $cwls = nodestone.create(
  ({ id }: { id: string }) => `/crossworld_linkshell/${id}`,
  {
    schema: z.object({
      name: z.string().meta({ selector: "p.frame__cwls__name" }),
      server: z.object({
        region: z.string().meta({ selector: "span.frame__cwls__world" }),
      }),
      formed_at: z
        .preprocess((val: string) => {
          const match = val.match(/ldst_strftime\((\d+)/);
          return match ? parseInt(match[1], 10) * 1000 : val;
        }, z.coerce.date())
        .meta({
          selector: "span.frame__cwls__formed > script",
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
                name: z
                  .string()
                  .meta({ selector: "li.entry__chara_info__linkshell > span" }),
                icon: z.url().meta({
                  selector: "li.entry__chara_info__linkshell > img",
                  attribute: "src",
                }),
              })
              .nullable()
              .default(null),
          })
        )
        .meta({
          selector: "div.linkshell_characters div.entry__bg",
        }),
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
  "CWLS creation date (newest to oldest)": 1,
  "CWLS creation date (oldest to newest)": 2,
  "CWLS name (A to Z)": 3,
  "CWLS name (Z to A)": 4,
  "Membership (high to low)": 5,
  "Membership (low to high)": 6,
} as const;

export const cwls = Object.assign($cwls, {
  search: nodestone.create("/crossworld_linkshell", {
    query: z.object({
      q: z.string(),
      dcname: z
        .preprocess((key: keyof typeof region) => region[key], z.enum(region))
        .optional(),
      crossworld_linkshell_count: z
        .enum(["1-10", "11-30", "31-50", "50-"])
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
                const pattern = /lodestone\/crossworld_linkshell\/(\d+)\//;
                return val.match(pattern)?.[1].trim() ?? val.trim();
              }, z.string())
              .meta({
                selector: "a",
                attribute: "href",
                pattern: /lodestone\/crossworld_linkshell\/(\d+)\//.source,
              }),
            name: z.string().meta({ selector: "div > h4" }),
            server: z.object({
              region: z.string().meta({ selector: "li:first-of-type" }),
            }),
            members: z.coerce
              .number()
              .meta({ selector: "li:last-of-type > span" }),
          })
        )
        .meta({ selector: "div.linkshells > div" }),
    }),
  }),
});
