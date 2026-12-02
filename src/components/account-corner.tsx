import Link from "next/link";
import { getUnreadCount, getViewer } from "@/lib/viewer";
import { ProfileMenu } from "./profile-menu";

export async function AccountCorner() {
  const viewer = await getViewer();
  if (!viewer) {
    return (
      <nav className="flex items-center gap-3 text-[0.72rem] uppercase tracking-[0.14em]">
        <Link href="/login" className="hover:underline underline-offset-4">
          Log in
        </Link>
        <span className="text-rule">/</span>
        <Link href="/signup" className="btn btn-primary !px-3 !py-1.5">
          Sign up
        </Link>
      </nav>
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
