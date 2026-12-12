// Stable provider keys shared by the private identity service.
export const SOCIAL_PROVIDERS=Object.freeze(["google","telegram","discord","x"]);
export const isSocialProvider=value=>SOCIAL_PROVIDERS.includes(value);
