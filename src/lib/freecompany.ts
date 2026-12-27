import * as z from "zod";
import { nodestone } from "../client";
import type { NumberResolvable } from "../types";

const $freecompany = nodestone.create(
  ({ id }: { id: NumberResolvable }) => `/freecompany/${id}`,
  {
    schema: z.object({
      name: z.string().meta({ selector: "h2.entry__name" }),
      server: z
        .preprocess(
          (val: string) => {
            return val.match(/^(?<world>.+?)\s*\[(?<dc>.*?)\]$/)?.groups;
          },
          z.object({ world: z.string(), dc: z.string() })
        )
        .meta({
          selector: "p.entry__world:last-of-type",
          pattern: /^(?<world>.+?)\s*\[(?<dc>.*?)\]$/.source,
        }),
      slogan: z
        .string()
        .meta({ selector: "p.freecompany__text:first-of-type" }),
      tag: z
        .preprocess((val: string) => {
          return val.match(/«(\S+)»/)?.[1].trim() ?? val.trim();
        }, z.string())
        .meta({
          selector: "p.freecompany__text > span.freecompany__text__tag",
          regex: /«(\S+)»/.source,
        }),
      formed_at: z
        .preprocess((val: string) => {
          const match = val.match(/ldst_strftime\((\d+)/);
          return match ? parseInt(match[1], 10) * 1000 : val;
        }, z.coerce.date())
        .meta({
          selector: "p.freecompany__text > script",
          pattern: /ldst_strftime\((\d+)/.source,
        }),
      stats: z.object({
        members: z
          .preprocess((val: string) => {
            return val.match(/(\d+)/)?.[1].trim() ?? val.trim();
          }, z.coerce.number())
          .meta({
            selector: "p.freecompany__text:nth-child(15)",
            pattern: /(\d+)/.source,
          }),
        rank: z
          .preprocess((val: string) => {
            return val.match(/(\d+)/)?.[1].trim() ?? val.trim();
          }, z.coerce.number())
          .meta({
            selector: "p.freecompany__text:nth-child(17)",
            pattern: /(\d+)/.source,
          }),
        rankings: z.object({
          weekly: z
            .preprocess((val: string) => {
              if (val.startsWith("--")) return 0;
              return val.match(/(\d+)/)?.[1].trim() ?? val.trim();
            }, z.coerce.number())
            .meta({
              selector: "table.character__ranking__data tr:nth-child(1) > td",
              pattern: /(\d+)/.source,
            }),
          monthly: z
            .preprocess((val: string) => {
              if (val.startsWith("--")) return 0;
              return val.match(/(\d+)/)?.[1].trim() ?? val.trim();
            }, z.coerce.number())
            .meta({
              selector: "table.character__ranking__data tr:nth-child(2) > td",
              pattern: /(\d+)/.source,
            }),
        }),
      }),
      grand_company: z.object({
        name: z
          .preprocess((val: string) => {
            return val.match(/^(\D+) <\D+>/)?.[1].trim() ?? val.trim();
          }, z.string())
          .meta({
            selector: "p.entry__world:first-of-type",
            pattern: /^(\D+) <\D+>/.source,
          }),
        reputation: z
          .object({
            name: z
              .string()
              .meta({ selector: "p.freecompany__reputation__gcname" }),
            icon: z.url().meta({
              selector: "div.freecompany__reputation__icon > img",
              attribute: "src",
            }),
            rank: z
              .string()
              .meta({ selector: "p.freecompany__reputation__rank" }),
          })
          .array()
          .meta({ selector: "div.freecompany__reputation" }),
      }),
      estate: z
        .object({
          name: z.string().meta({ selector: "p.parts__text:nth-child(26)" }),
          address: z.string().meta({ selector: "p.parts__text:nth-child(28)" }),
          greeting: z
            .string()
            .meta({ selector: "p.freecompany__estate__greeting" }),
        })
        .nullable()
        .default(null),
      recruitment: z.object({
        active: z
          .string()
          .meta({ selector: "p.freecompany__text:nth-child(33)" }),
        recruitment: z
          .string()
          .meta({ selector: "span.freecompany__recruitment" }),
        focus: z
          .object({
            name: z.string().meta({ selector: "p" }),
            icon: z.url().meta({ selector: "div > img", attribute: "src" }),
          })
          .array()
          .meta({
            selector: 'ul.freecompany__focus_icon > li:not([class*="off"])',
          }),
        seeking: z
          .object({
            name: z.string().meta({ selector: "img", attribute: "alt" }),
            icon: z.url().meta({ selector: "img", attribute: "src" }),
          })
          .array()
          .meta({ selector: "ul.freecompany__seeking_icon > li" }),
      }),
    }),
  }
);

const focus = {
  "Not specified": -1,
  "Role-playing": 0,
  Leveling: 1,
  Casual: 2,
  Hardcore: 3,
  Dungeons: 4,
  Guildhests: 5,
  Trials: 6,
  Raids: 7,
  PvP: 8,
} as const;

const seeking = {
  "Not specified": -1,
  Tank: 16,
  Healer: 17,
  DPS: 18,
  Crafter: 19,
  Gatherer: 20,
} as const;

const active = {
  "Weekdays Only": 1,
  "Weekends Only": 2,
  Always: 3,
} as const;

const recruitment = { Closed: 0, Open: 1 } as const;

const housing = {
  "No Estate or Plot": 0,
  "Plot Only": 1,
  "Estate Built": 2,
} as const;

const gcid = {
  None: 0,
  Maelstrom: 1,
  "Order of the Twin Adder": 2,
  "Immortal Flames": 3,
} as const;

const order = {
  "Company formation date (newest to oldest)": 1,
  "Company formation date (oldest to newest)": 2,
  "Company name (A to Z)": 3,
  "Company name (Z to A)": 4,
  "Membership (high to low)": 5,
  "Membership (low to high)": 6,
} as const;

export const freecompany = Object.assign($freecompany, {
  search: nodestone.create("/freecompany", {
    query: z.object({
      q: z.string(),
      worldname: z.string().optional(),
      cf_public: z.stringbool().optional(),
      character_count: z.enum(["1-10", "11-30", "31-50", "50-"]).optional(),
      activities: z
        .preprocess((key: keyof typeof focus) => focus[key], z.enum(focus))
        .optional(),
      roles: z
        .preprocess(
          (key: keyof typeof seeking) => seeking[key],
          z.enum(seeking)
        )
        .optional(),
      activetime: z
        .preprocess((key: keyof typeof active) => active[key], z.enum(active))
        .optional(),
      join: z
        .preprocess(
          (key: keyof typeof recruitment) => recruitment[key],
          z.enum(recruitment)
        )
        .optional(),
      house: z
        .preprocess(
          (key: keyof typeof housing) => housing[key],
          z.enum(housing)
        )
        .optional(),
      gcid: z
        .preprocess((key: keyof typeof gcid) => gcid[key], z.enum(gcid))
        .optional(),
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
        .object({
          id: z
            .preprocess((val: string) => {
              const pattern = /lodestone\/character\/(\d+)\//;
              return val.match(pattern)?.[1].trim() ?? val.trim();
            }, z.string())
            .meta({
              selector: "a.entry__block",
              attribute: "href",
              pattern: /lodestone\/character\/(\d+)\//.source,
            }),
          name: z.string().meta({ selector: "p.entry__name" }),
          server: z
            .preprocess(
              (val: string) => {
                const pattern = /(?<world>\w+)\s*\[(?<dc>\w+)\]/;
                return val.match(pattern)?.groups;
              },
              z.object({ world: z.string(), dc: z.string() })
            )
            .meta({
              selector: "p.entry__world:last-of-type",
              pattern: /(?<world>\w+)\s*\[(?<dc>\w+)\]/.source,
            }),
          crest: z.array(z.url()).meta({
            selector: "div.entry__freecompany__crest__image > img",
            attribute: "src",
          }),
          grand_company: z
            .preprocess(
              (val: string) => {
                return (
                  val.match(/(?<name>\D+) <(?<rank>\D+)>/)?.groups ?? val.trim()
                );
              },
              z.object({ name: z.string(), rank: z.string() })
            )
            .meta({
              selector: "p.entry__world",
              pattern: /(?<name>\D+) <(?<rank>\D+)>/.source,
            }),
          active: z
            .preprocess((val: string) => {
              return val.match(/^[^:]+:\s*(.+)$/)?.[1].trim() ?? val.trim();
            }, z.string())
            .meta({
              selector: "ul.entry__freecompany__fc-active li:first-of-type",
              pattern: /^[^:]+:\s*(.+)$/.source,
            }),
          recruitment: z
            .preprocess((val: string) => {
              return val.match(/^[^:]+:\s*(.+)$/)?.[1].trim() ?? val.trim();
            }, z.string())
            .meta({
              selector: "ul.entry__freecompany__fc-active li:last-of-type",
              pattern: /^[^:]+:\s*(.+)$/.source,
            }),
          members: z.coerce
            .number()
            .meta({ selector: "li.entry__freecompany__fc-member" }),
          estate: z
            .string()
            .meta({ selector: "li.entry__freecompany__fc-housing" }),
          formed_at: z
            .preprocess((val: string) => {
              const match = val.match(/ldst_strftime\((\d+)/);
              return match ? parseInt(match[1], 10) * 1000 : val;
            }, z.coerce.date())
            .meta({
              selector: "li.entry__freecompany__fc-day > script",
              pattern: /ldst_strftime\((\d+)/.source,
            }),
        })
        .array()
        .meta({ selector: "div.freecompanies > div" }),
    }),
  }),
});

export const members = nodestone.create(
  ({ id }: { id: NumberResolvable }) => `/freecompany/${id}/member`,
  {
    schema: z.object({
      total: z
        .preprocess((val: string) => {
          return val.match(/(\d+)/)?.[1].trim() ?? val.trim();
        }, z.coerce.number())
        .meta({ selector: "div.parts__fraction", pattern: /(\d+)/.source }),
      items: z
        .object({
          id: z
            .preprocess((val: string) => {
              return val.match(/(\d+)/)?.[1].trim() ?? val.trim();
            }, z.coerce.number())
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
          rank: z.object({
            name: z.string().meta({
              selector: "ul.entry__chara_info > li:first-of-type > span",
            }),
            icon: z.url().meta({
              selector: "ul.entry__chara_info > li:first-of-type > img",
              attribute: "src",
            }),
          }),
        })
        .array()
        .meta({ selector: "div.freecompany_characters li.entry" }),
    }),
  }
);
