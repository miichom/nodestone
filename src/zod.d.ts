declare module "zod" {
  interface GlobalMeta {
    selector: string;
    attribute?: string;
    pattern?: string;
  }
}

export {};
