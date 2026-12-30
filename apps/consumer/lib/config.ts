export const APP_ORIGIN = new URL(
  process.env.PORTLESS_URL || process.env.APP_ORIGIN || "https://easysii-demo.localhost",
);
/** Where easySII listens. */
export const EASYSII_URL = new URL(process.env.EASYSII_URL || "https://easysii.localhost");
/** The resource URI of its API, as registered in AndCo: the audience of the token. */
export const RESOURCE = process.env.EASYSII_RESOURCE || "https://easysii.localhost/api";
/** The two properties of the simulated SII. A real application would let the person type a rol. */
export const ROLS = ["13101-00123-045", "13114-00456-012"] as const;
