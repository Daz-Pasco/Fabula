const uuid = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";
const originalName = new RegExp(`^${uuid}$`);
const textName = new RegExp(`^personal-(${uuid})$`);

export const textIdOf = (attemptId: string) => `personal-${attemptId}`;

export const attemptOf = (name: string) => textName.exec(name)?.[1];

export const isOriginal = (name: string) => originalName.test(name);
