import * as z from "zod";
import { nodestone } from "../client";
import type { NumberResolvable } from "../types";

const $linkshell = nodestone.create(
  ({ id }: { id: NumberResolvable }) => `/linkshell/${id}`,
  {
    schema: z.object({
      name: z.string().meta({ selector: "p.frame__chara__name" }),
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
        .meta({ selector: "div.linkshell_characters div.entry__bg" }),
    }),
  }
);

const order = {
  "Linkshell creation date (newest to oldest)": 1,
  "Linkshell creation date (oldest to newest)": 2,
  "Linkshell name (A to Z)": 3,
  "Linkshell name (Z to A)": 4,
  "Membership (high to low)": 5,
  "Membership (low to high)": 6,
} as const;

export const linkshell = Object.assign($linkshell, {
  search: nodestone.create("/linkshell", {
    query: z.object({
      q: z.string(),
      worldname: z.string().optional(),
      character_count: z.enum(["1-10", "11-30", "31-50", "50-"]).optional(),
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
                const pattern = /lodestone\/linkshell\/(\d+)\//;
                return val.match(pattern)?.[1].trim() ?? val.trim();
              }, z.string())
              .meta({
                selector: "a",
                attribute: "href",
                pattern: /lodestone\/linkshell\/(\d+)\//.source,
              }),
            name: z.string().meta({ selector: "h4" }),
            server: z
              .preprocess(
                (val: string) => {
                  const match = val.match(/^(?<world>.+?)\s*\[(?<dc>.*?)\]$/);
                  return match?.groups as { world: string; dc: string };
                },
                z.object({ world: z.string(), dc: z.string() })
              )
              .meta({
                selector: "li.btn__icon__inner--left",
                regex: /^(?<world>.+?)\s*\[(?<dc>.*?)\]$/.source,
              }),
            members: z.coerce
              .number()
              .meta({ selector: "li.btn__icon__inner--right > span" }),
          })
        )
        .meta({ selector: "div.linkshells > div" }),
    }),
  }),
});
