import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@fabula/ui/primitives/avatar";
import { cn } from "@fabula/ui/utils/cn";
import { UserRound } from "lucide-react";

function getAvatarInitials(fullName: string) {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

export function ProfileAvatar({
  name,
  image,
  className,
}: {
  name: string;
  image?: string | null;
  className?: string;
}) {
  const initials = getAvatarInitials(name);

  return (
    <Avatar className={cn("size-9 after:hidden", className)}>
      {image ? (
        <AvatarImage src={image} alt="" referrerPolicy="no-referrer" />
      ) : null}
      <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">
        {initials || <UserRound aria-hidden="true" className="size-4" />}
      </AvatarFallback>
    </Avatar>
  );
}
