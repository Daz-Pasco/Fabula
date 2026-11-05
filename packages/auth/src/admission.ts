import { EMAIL_NOT_VERIFIED } from "@fabula/contracts/identity/sign-in-errors";
import type { BetterAuthOptions } from "better-auth";

type ValidateUserInfo = NonNullable<
  NonNullable<BetterAuthOptions["user"]>["validateUserInfo"]
>;

export const admitGoogleAccount: ValidateUserInfo = ({ user }) => {
  if (!user.email || !user.emailVerified) return { error: EMAIL_NOT_VERIFIED };
};
