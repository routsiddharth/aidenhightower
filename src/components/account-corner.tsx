import Link from "next/link";
import { getUnreadCount, getViewer } from "@/lib/viewer";
import { ProfileMenu } from "./profile-menu";

export async function AccountCorner() {
  const viewer = await getViewer();
  if (!viewer) {
    return (
      <div className="flex items-center gap-4 whitespace-nowrap max-[360px]:gap-2.5 sm:gap-7">
        <Link href="/login" className="eyebrow !text-current hover:underline underline-offset-[6px]">
          Log in
        </Link>
        <Link
          href="/signup"
          className="eyebrow !text-current border border-current px-3 py-1 sm:px-4 transition-colors hover:bg-ink hover:!text-paper hover:border-ink"
        >
          Sign up
        </Link>
      </div>
    );
  }
  const unread = await getUnreadCount(viewer);
  const name = viewer.mode === "photographer" ? viewer.photographer!.display_name : viewer.profile.full_name;
  const avatar = viewer.mode === "photographer" ? viewer.photographer!.portrait_url : viewer.profile.avatar_url;
  return (
    <ProfileMenu
      name={name || viewer.email}
      avatar={avatar}
      unread={unread}
      mode={viewer.mode}
      hasPhotographer={Boolean(viewer.photographer)}
    />
  );
}
