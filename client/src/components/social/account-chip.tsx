import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { AccountView } from "@/lib/social/platforms";
import { cn } from "@/lib/utils";

/** Who a platform is connected as: picture, name and handle. */
export function AccountChip({ account, className }: { account: AccountView; className?: string }) {
  const initial = Array.from(account.name.trim())[0]?.toLocaleUpperCase() ?? "?";
  return <span className={cn("flex min-w-0 items-center gap-2", className)}>
    <Avatar className="[--avatar-size:--spacing(6)]">
      {account.avatar && <AvatarImage src={account.avatar} alt="" referrerPolicy="no-referrer" />}
      <AvatarFallback>{initial}</AvatarFallback>
    </Avatar>
    <span className="min-w-0 leading-tight">
      <span className="block truncate text-sm font-medium">{account.name}</span>
      {account.handle && account.handle !== account.name && <span className="block truncate text-xs text-muted-foreground">{account.handle}</span>}
    </span>
  </span>;
}
