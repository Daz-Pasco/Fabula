import { Button } from "@fabula/ui/primitives/button";
import { LogOut } from "lucide-react";
import { useSession } from "../../app/session";
import { useSignOut } from "../../app/use-sign-out";
import { GoogleIcon } from "../../shared/google-icon";
import { ProfileAvatar } from "../../shared/profile-avatar";
import { DeleteAccountDialog } from "./delete-account-dialog";
import { SettingsGroup, SettingsRow } from "./section";

export function AccountSection() {
  const session = useSession();
  const { user } = session;
  const signOut = useSignOut();

  return (
    <>
      <SettingsGroup
        id="profile-title"
        title="Profile"
        description="Your name and photo come from Google."
      >
        <div className="flex items-center gap-4 p-4 sm:px-5">
          <ProfileAvatar
            name={user.name}
            image={user.image}
            className="size-14"
          />
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-title">{user.name}</h3>
            <p className="wrap-anywhere text-sm text-muted-foreground">
              {user.email}
            </p>
          </div>
          <span className="flex items-center gap-2 text-sm text-muted-foreground max-sm:hidden [&_svg]:size-4">
            <GoogleIcon />
            Google account
          </span>
        </div>
      </SettingsGroup>
      <SettingsGroup id="access-title" title="Access">
        <SettingsRow
          title="This device"
          description="Sign out of Fabula in this browser."
        >
          <Button
            variant="outline"
            disabled={signOut.isPending}
            onClick={() => signOut.mutate()}
          >
            <LogOut aria-hidden="true" />
            Sign out
          </Button>
        </SettingsRow>
        <SettingsRow
          title="Delete account"
          description="Permanently erase your profile, library, reviews, friends, reading interests, personal documents, and chat history."
        >
          <DeleteAccountDialog session={session} />
        </SettingsRow>
      </SettingsGroup>
    </>
  );
}
