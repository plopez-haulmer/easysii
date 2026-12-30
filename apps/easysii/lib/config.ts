export const APP_ORIGIN = new URL(process.env.PORTLESS_URL || process.env.APP_ORIGIN || "https://easysii.localhost");
/** The resource URI registered in AndCo: the audience of the tokens, not where this server listens. */
export const RESOURCE = process.env.EASYSII_RESOURCE || "https://easysii.localhost/api";
