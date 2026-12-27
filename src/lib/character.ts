import * as z from "zod";
import { nodestone } from "../client";
import type { NumberResolvable } from "../types";

const race = {
  Hyur: "race_1",
  Elezen: "race_2",
  Lalafell: "race_3",
  "Miqo'te": "race_4",
  Roegadyn: "race_5",
  "Au Ra": "race_6",
  Hrothgar: "race_7",
  Viera: "race_8",
} as const;

const clan = {
  Midlander: "tribe_1",
  Highlander: "tribe_2",
  Wildwood: "tribe_3",
  Duskwight: "tribe_4",
  Plainsfolk: "tribe_5",
  Dunesfolk: "tribe_6",
  "Seeker of the Sun": "tribe_7",
  "Keeper of the Moon": "tribe_8",
  "Sea Wolf": "tribe_9",
  Hellsguard: "tribe_10",
  Raen: "tribe_11",
  Xaela: "tribe_12",
  Helions: "tribe_13",
  "The Lost": "tribe_14",
  Rava: "tribe_15",
  Veena: "tribe_16",
} as const;

const $character = nodestone.create(
  ({ id }: { id: NumberResolvable }) => `/character/${id}`,
  {
    schema: z.object({
      name: z.string().meta({ selector: "p.frame__chara__name" }),
      avatar: z.url().meta({
        selector: "div.frame__chara__face > img",
        attribute: "src",
      }),
      portrait: z
        .url()
        .meta({
          selector: "div.character__detail__image img",
          attribute: "src",
        })
        .nullable()
        .default(null),
      server: z
        .preprocess(
          (val: string) => {
            const pattern = /(?<world>\w+)\s*\[(?<dc>\w+)\]/;
            return val.match(pattern)?.groups;
          },
          z.object({ world: z.string(), dc: z.string() })
        )
        .meta({
          selector: "p.frame__chara__world",
          pattern: /(?<world>\w+)\s*\[(?<dc>\w+)\]/.source,
        }),
      title: z
        .string()
        .nullable()
        .default(null)
        .meta({ selector: "p.frame__chara__title" }),
      bio: z.string().meta({ selector: "div.character__character_profile" }),
      race: z
        .preprocess((val: string) => {
          const pattern = new RegExp(`(${Object.keys(race).join("|")})`);
          return val.match(pattern)?.[1].trim() ?? val.trim();
        }, z.string())
        .meta({
          selector:
            "div.character-block:nth-child(2) p.character-block__profile",
          pattern: `(${Object.keys(race).join("|")})`,
        }),
      clan: z
        .preprocess((val: string) => {
          const pattern = new RegExp(`(${Object.keys(clan).join("|")})`);
          return val.match(pattern)?.[1].trim() ?? val.trim();
        }, z.string())
        .meta({
          selector:
            "div.character-block:nth-child(2) p.character-block__profile",
          pattern: `(${Object.keys(clan).join("|")})`,
        }),
      gender: z
        .preprocess(
          (val: string) => {
            const match = val.match(/([♀,♂])/)?.[1];
            return match === "♂" ? "Male" : "Female";
          },
          z.literal(["Male", "Female"])
        )
        .meta({
          selector:
            "div.character-block:nth-child(2) p.character-block__profile",
          pattern: /([♀,♂])/.source,
        }),
      nameday: z.string().meta({ selector: "p.character-block__birth" }),
      guardian: z
        .string()
        .meta({ selector: "p.character-block__profile:nth-of-type(4)" }),
      citystate: z.string().meta({
        selector: "div.character-block:nth-child(4) p.character-block__profile",
      }),
      grand_company: z
        .object({
          name: z
            .preprocess((val: string) => {
              const pattern = /(\D+) \/ \D+/;
              return val.match(pattern)?.[1].trim() ?? val.trim();
            }, z.string())
            .meta({
              selector:
                "div.character-block:nth-of-type(4) p.character-block__profile",
              pattern: /(\D+) \/ \D+/.source,
            }),
          rank: z.object({
            name: z
              .preprocess((val: string) => {
                const pattern = /\D+ \/ (\D+)/;
                return val.match(pattern)?.[1].trim() ?? val.trim();
              }, z.string())
              .meta({
                selector:
                  "div.character-block:nth-of-type(4) p.character-block__profile",
                pattern: /\D+ \/ (\D+)/.source,
              }),
            icon: z.url().meta({
              selector: "div.character-block:nth-of-type(4) > img",
              attribute: "src",
            }),
          }),
        })
        .nullable()
        .default(null),
      free_company: z
        .object({
          id: z
            .preprocess((val: string) => {
              const pattern = /lodestone\/freecompany\/(\S+)\//;
              return val.match(pattern)?.[1].trim() ?? val.trim();
            }, z.string())
            .meta({
              selector: 'a.entry__freecompany[href*="/freecompany/"]',
              attribute: "href",
              pattern: /lodestone\/freecompany\/(\S+)\//.source,
            }),
          name: z.string().meta({
            selector:
              'a.entry__freecompany[href*="/freecompany/"] div.character__freecompany__name > h4',
          }),
          crest: z.url().array().meta({
            selector:
              'a.entry__freecompany[href*="/freecompany/"] div.character__freecompany__crest__image > img',
            attribute: "src",
          }),
        })
        .nullable()
        .default(null),
      pvp_team: z
        .object({
          id: z
            .preprocess((val: string) => {
              const pattern = /lodestone\/pvpteam\/(\S+)\//;
              return val.match(pattern)?.[1].trim() ?? val.trim();
            }, z.string())
            .meta({
              selector: 'a.entry__freecompany[href*="/pvpteam/"]',
              attribute: "href",
              pattern: /lodestone\/pvpteam\/(\S+)\//.source,
            }),
          name: z.string().meta({
            selector:
              'a.entry__freecompany[href*="/pvpteam/"] div.character__freecompany__name > h4',
          }),
          crest: z.url().array().meta({
            selector:
              'a.entry__freecompany[href*="/pvpteam/"] div.character__freecompany__crest__image > img',
            attribute: "src",
          }),
        })
        .nullable()
        .default(null),
      stats: z
        .object({
          key: z.string().meta({ selector: "p.character__param__text" }),
          value: z.coerce.number().meta({ selector: "span" }),
        })
        .array()
        .meta({ selector: "ul.character__param div" }),
      attributes: z
        .preprocess(
          (val: string) => {
            const groups = val.match(/^(?<key>\D+)(?<value>\d+)/)?.groups;
            return {
              key: groups?.key.trim().replace("\n\t\t", ""),
              value: groups?.value,
            };
          },
          z.object({ key: z.string(), value: z.coerce.number() })
        )
        .array()
        .meta({
          selector: "table.character__param__list tr",
          pattern: /^(?<key>\D+)(?<value>\d+)/.source,
        }),
    }),
  }
);

const classjob = {
  Tank: "_class_TANK",
  Healer: "_class_HEALER",
  DPS: "_class_DPS",
  Crafter: "_class_CRAFTER",
  Gatherer: "_class_GATHERER",
  Gladiator: 1, // 1.21
  Pugilist: 2,
  Marauder: 3,
  Lancer: 4,
  Archer: 5,
  Conjurer: 6,
  Thaumaturge: 7,
  Carpenter: 8,
  Blacksmith: 9,
  Armorer: 10,
  Goldsmith: 11,
  Leatherworker: 12,
  Weaver: 13,
  Alchemist: 14,
  Culinarian: 15,
  Miner: 16,
  Botanist: 17,
  Fisher: 18,
  Paladin: 19,
  Monk: 20,
  Warrior: 21,
  Dragoon: 22,
  Bard: 23,
  "White Mage": 24,
  "Black Mage": 25,
  Arcanist: 26, // 2.0
  Summoner: 27,
  Scholar: 28,
  Rogue: 29, // 2.4
  Ninja: 30,
  Machinist: 31, // 3.0
  "Dark Knight": 32,
  Astrologian: 33,
  Samurai: 34, // 4.0
  "Red Mage": 35,
  "Blue Mage": 36, // 4.5
  Gunbreaker: 37, // 5.0
  Dancer: 38,
  Reaper: 39, // 6.0
  Sage: 40,
  Viper: 41, // 7.0
  Pictomancer: 42,
  Beastmaster: 43, // 7.56
} as const;

const gcid = {
  None: 0,
  Maelstrom: 1,
  "Order of the Twin Adder": 2,
  "Immortal Flames": 3,
} as const;

const blog_lang = {
  English: "en",
  French: "fr",
  German: "de",
  Japanese: "ja",
} as const;

const order = {
  "Character creation date (newest to oldest)": 1,
  "Character creation date (oldest to newest)": 2,
  "Character name (A to Z)": 3,
  "Character name (Z to A)": 4,
  "World (A to Z)": 5,
  "World (Z to A)": 6,
  "Level (descending)": 7,
  "Level (ascending)": 8,
} as const;

export const character = Object.assign($character, {
  search: nodestone.create("/character", {
    query: z.object({
      q: z.string(),
      worldname: z.string().optional(),
      classjob: z
        .preprocess(
          (key: keyof typeof classjob) => classjob[key],
          z.enum(classjob)
        )
        .optional(),
      race_tribe: z
        .preprocess(
          (key: keyof typeof race & keyof typeof clan) =>
            race[key] ?? clan[key],
          z.union([z.enum(race), z.enum(clan)])
        )
        .optional(),
      gcid: z
        .preprocess((key: keyof typeof gcid) => gcid[key], z.enum(gcid))
        .array()
        .optional(),
      blog_lang: z
        .preprocess(
          (key: keyof typeof blog_lang) => blog_lang[key],
          z.enum(blog_lang)
        )
        .array()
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
              selector: "a.entry__chara__link",
              attribute: "href",
              pattern: /lodestone\/character\/(\d+)\//.source,
            }),
          name: z.string().meta({ selector: "p.entry__name" }),
          avatar: z.url().meta({
            selector: "div.entry__chara__face > img",
            attribute: "src",
          }),
          server: z
            .preprocess(
              (val: string) => {
                const pattern = /(?<world>\w+)\s*\[(?<dc>\w+)\]/;
                return val.match(pattern)?.groups;
              },
              z.object({ world: z.string(), dc: z.string() })
            )
            .meta({
              selector: "p.entry__world",
              pattern: /(?<world>\w+)\s*\[(?<dc>\w+)\]/.source,
            }),
          blog_lang: z
            .preprocess(
              (val: string) => val.toLowerCase().split("/"),
              z.literal(["en", "fr", "de", "ja"]).array()
            )
            .meta({ selector: "div.entry__chara__lang" }),
        })
        .array()
        .meta({ selector: "div.characters > div" }),
    }),
  }),
});

export const achievements = nodestone.create(
  ({ id }: { id: NumberResolvable }) => `/character/${id}/achievement`,
  {
    query: z.object({
      order: z
        .preprocess(
          (key: "Sort by most recent" | "Sort by oldest") => {
            if (key === "Sort by oldest") return 2;
            return 1;
          },
          z.enum({ "Sort by most recent": 1, "Sort by oldest": 2 })
        )
        .optional(),
      page: z.number().min(1).optional(),
    }),
    schema: z.strictObject({
      score: z.coerce
        .number()
        .meta({ selector: "p.achievement__point > span" }),
      total: z
        .preprocess((val: string) => {
          return val.match(/(\d+)/)?.[1].trim() ?? val.trim();
        }, z.coerce.number())
        .meta({ selector: "div.parts__fraction", pattern: /(\d+)/.source }),
      items: z
        .object({
          id: z
            .preprocess((val: string) => {
              const pattern =
                /lodestone\/character\/\d+\/achievement\/detail\/(\d+)/;
              return val.match(pattern)?.[1].trim() ?? val.trim();
            }, z.coerce.number())
            .meta({
              selector: "a",
              attribute: "href",
              pattern: /lodestone\/character\/\d+\/achievement\/detail\/(\d+)/
                .source,
            }),
          name: z
            .preprocess((val: string) => {
              const pattern = /"(\D+)"/;
              return val.match(pattern)?.[1].trim() ?? val.trim();
            }, z.string())
            .meta({
              selector: "p.entry__activity__txt",
              pattern: /"(\D+)"/.source,
            }),
          icon: z.url().meta({ selector: "img", attribute: "src" }),
          obtained_at: z
            .preprocess((val: string) => {
              const match = val.match(/ldst_strftime\((\d+)/);
              return match ? parseInt(match[1], 10) * 1000 : val;
            }, z.coerce.number())
            .meta({
              selector: "time.entry__activity__time > script",
              pattern: /ldst_strftime\((\d+)/.source,
            }),
        })
        .array()
        .meta({ selector: "div.ldst__bg li.entry" }),
    }),
  }
);

export const classjobs = nodestone.create(
  ({ id }: { id: NumberResolvable }) => `/character/${id}/class_job`,
  {
    schema: z.strictObject({
      dow_dom: z
        .object({
          name: z
            .preprocess((val: string) => {
              const pattern = /^([^[(]+)/;
              return val.match(pattern)?.[1].trim() ?? val.trim();
            }, z.string())
            .meta({
              selector: "div.character__job__name",
              pattern: /^([^[(]+)/.source,
            }),
          level: z.coerce
            .number()
            .meta({ selector: "div.character__job__level" }),
          exp: z
            .preprocess(
              (val: string) => {
                const pattern = /^(?<current>[\d,. ]+) \/ (?<max>[\d,. ]+)/;
                return val.match(pattern)?.groups ?? {};
              },
              z.object({
                current: z.coerce.number().default(0),
                max: z.coerce.number().default(0),
              })
            )
            .meta({
              selector: "div.character__job__exp",
              pattern: /^(?<current>[\d,. ]+) \/ (?<max>[\d,. ]+)/.source,
            }),
        })
        .array()
        .meta({
          selector:
            "div.ldst__bg > div.character__job__role:nth-of-type(-n + 4) li",
        }),
      doh_dol: z
        .object({
          name: z
            .preprocess((val: string) => {
              const pattern = /^([^[(]+)/;
              return val.match(pattern)?.[1].trim() ?? val.trim();
            }, z.string())
            .meta({
              selector: "div.character__job__name",
              pattern: /^([^[(]+)/.source,
            }),
          level: z.coerce
            .number()
            .meta({ selector: "div.character__job__level" }),
          exp: z
            .preprocess(
              (val: string) => {
                const pattern = /^(?<current>[\d,. ]+) \/ (?<max>[\d,. ]+)/;
                return val.match(pattern)?.groups ?? {};
              },
              z.object({
                current: z.coerce.number().default(0),
                max: z.coerce.number().default(0),
              })
            )
            .meta({
              selector: "div.character__job__exp",
              pattern: /^(?<current>[\d,. ]+) \/ (?<max>[\d,. ]+)/.source,
            }),
        })
        .array()
        .meta({
          selector:
            "div.ldst__bg > div.character__job__role:nth-of-type(n + 5):nth-of-type(-n + 6) li",
        }),
      field_operations: z
        .object({
          name: z.string().meta({ selector: "div.character__job__name-sp" }),
          level: z.coerce
            .number()
            .meta({ selector: "div.character__job__level" }),
          exp: z
            .preprocess(
              (val: string) => {
                const pattern = /^(?<current>[\d,. ]+) \/ (?<max>[\d,. ]+)/;
                return val.match(pattern)?.groups ?? {};
              },
              z.object({
                current: z.coerce.number().default(0),
                max: z.coerce.number().default(0),
              })
            )
            .meta({
              selector: "div.character__job__exp",
              pattern: /^(?<current>[\d,. ]+) \/ (?<max>[\d,. ]+)/.source,
            }),
        })
        .array()
        .meta({
          selector:
            "div.ldst__bg > div.character__job__role:has(div.character__job__name-sp)",
        }),
      phantom_jobs: z.object({
        name: z.string().meta({ selector: "p.character__support_job__name" }),
        level: z
          .preprocess((val: string) => {
            return val.match(/(\d+)/)?.[1].trim() ?? val.trim();
          }, z.coerce.number())
          .meta({
            selector: "p.character__support_job__level",
            pattern: /(\d+)/.source,
          }),
        exp: z
          .preprocess(
            (val: string) => {
              const pattern = /^(?<current>[\d,. ]+) \/ (?<max>[\d,. ]+)/;
              return val.match(pattern)?.groups ?? {};
            },
            z.object({
              current: z.coerce.number().default(0),
              max: z.coerce.number().default(0),
            })
          )
          .meta({
            selector: "p.character__support_job__exp",
            pattern: /^(?<current>[\d,. ]+) \/ (?<max>[\d,. ]+)/.source,
          })
          .array()
          .meta({ selector: "div.character__support_job li" }),
      }),
    }),
  }
);

export const emote = nodestone.create(
  ({ id }: { id: NumberResolvable }) => `/character/${id}/emote`,
  {
    schema: z
      .strictObject({
        id: z.string().meta({ selector: "span[id]", attribute: "id" }),
        name: z.string().meta({ selector: "span.emote__name" }),
        icon: z.url().meta({ selector: "img", attribute: "src" }),
      })
      .array()
      .meta({ selector: "div.character__emote > ul.emote__list > li" }),
  }
);

export const equipment = nodestone.create(
  ({ id, index }: { id: NumberResolvable; index: NumberResolvable }) =>
    `/character/${id}/equipment/${index}`,
  {
    schema: z.strictObject({
      name: z
        .string()
        .meta({ selector: "h1.db-view__header__detail__item-name" }),
      icon: z.url().meta({
        selector: "img.db-view__header__item-image--icon",
        attribute: "src",
      }),
      category: z
        .string()
        .meta({ selector: "h2.db-view__header__detail__category-name" }),
      ilvl: z
        .preprocess((val: string) => {
          return val.match(/(\d+)/)?.[1].trim() ?? val.trim();
        }, z.coerce.number())
        .meta({
          selector: "h3.db-view__item-level",
          pattern: /(\d+)/.source,
        }),
      equip: z.object({
        classjob: z
          .preprocess((val: string) => {
            return val.match(/\b[A-Z]{3}\b/g) ?? [val.trim()];
          }, z.string().array())
          .meta({
            selector: "div.db-view__item-equip-text p:nth-of-type(1)",
            pattern: /\b[A-Z]3\b/g.source,
          }),
        level: z
          .preprocess((val: string) => {
            return val.match(/(\d+)/)?.[1].trim() ?? val.trim();
          }, z.coerce.number())
          .meta({
            selector: "div.db-view__item-equip-text p:nth-of-type(2)",
            pattern: /(\d+)/.source,
          }),
        attributes: z.object({
          main: z
            .object({
              key: z.string().meta({ selector: "dt" }),
              value: z.coerce.number().meta({ selector: "dd" }),
            })
            .array()
            .meta({
              selector: `div.db-view__item-info dl.db-view__item-info__list--main-status`,
            }),
          bonus: z
            .object({
              key: z.string().meta({ selector: "span.name" }),
              value: z.coerce.number().meta({ selector: "span.value" }),
            })
            .array()
            .meta({
              selector: `div.db-view__item-info ul.db-view__item-info__list--bonuses > li`,
            }),
          effect: z
            .preprocess(
              (val: string) => {
                const groups = val.match(/^(?<key>\D+)(?<value>\d+)/)?.groups;
                return {
                  key: groups?.key.trim().replace("\n\t\t", ""),
                  value: groups?.value,
                };
              },
              z.object({ key: z.string(), value: z.coerce.number() })
            )
            .optional()
            .meta({
              selector: "div.db-view__series_bonus li",
              regex: /^(?<type>\D+) (?<value>\W\d+)/.source,
            }),
          glamour: z.object({
            name: z.string().meta({ selector: "div.db-item__list__box h4" }),
            icon: z.url().meta({
              selector: "div.db-item__list__item-icon img",
              attribute: "src",
            }),
            dye: z
              .string()
              .array()
              .meta({ selector: "div.character-item__stain-obj > a" }),
            materia: z
              .preprocess(
                (val: string) => {
                  const groups = val.match(
                    /(?<key>\D+) \+(?<value>\d+)/
                  )?.groups;
                  return {
                    key: groups?.key.trim().replace("\n\t\t", ""),
                    value: groups?.value,
                  };
                },
                z.object({ key: z.string(), value: z.coerce.number() })
              )
              .array()
              .meta({
                selector: "ul.character-item__materia-list li p",
                pattern: /(?<key>\D+) \+(?<value>\d+)/.source,
              }),
          }),
        }),
      }),
    }),
  }
);

export const facewear = nodestone.create(
  ({ id }: { id: NumberResolvable }) => `/character/${id}/faceaccessory`,
  {
    schema: z
      .strictObject({
        id: z.string().meta({ selector: "span[id]", attribute: "id" }),
        name: z.string().meta({ selector: "span.faceaccessory__name" }),
        icon: z.url().meta({ selector: "img", attribute: "src" }),
      })
      .array()
      .meta({ selector: "div.character__emote > ul.emote__list > li" }),
  }
);

export const minion = nodestone.create(
  ({ id }: { id: NumberResolvable }) => `/character/${id}/minion`,
  {
    schema: z
      .strictObject({
        id: z.string().meta({ selector: "span[id]", attribute: "id" }),
        name: z.string().meta({ selector: "span.minion__name" }),
        icon: z.url().meta({ selector: "img", attribute: "src" }),
      })
      .array()
      .meta({ selector: "div.character__minions li, ul.minion__list > li" }),
  }
);

export const mount = nodestone.create(
  ({ id }: { id: NumberResolvable }) => `/character/${id}/mount`,
  {
    schema: z
      .strictObject({
        id: z.string().meta({ selector: "span[id]", attribute: "id" }),
        name: z.string().meta({ selector: "span.mount__name" }),
        icon: z.url().meta({ selector: "img", attribute: "src" }),
      })
      .array()
      .meta({ selector: "div.character__minions > ul.mount__list > li" }),
  }
);
