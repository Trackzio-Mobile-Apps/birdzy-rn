import type { Notification } from "./notifications.store";

export interface NotificationGroup extends Notification {
  memberIds: string[];
  actorCount: number;
}

/** Group post likes only; retain source IDs so reading a group reads every member. */
export function groupFeedNotifications(
  notifications: Notification[]
): NotificationGroup[] {
  const groups = new Map<string, NotificationGroup>();
  const actors = new Map<string, Set<string>>();
  const ordered = [...notifications].sort(
    (a, b) => (Date.parse(b.timestamp) || 0) - (Date.parse(a.timestamp) || 0)
  );
  for (const notification of ordered) {
    const groupable =
      notification.feedActivityType === "like" &&
      /^post:.+/.test(notification.actionUrl ?? "");
    const key = groupable
      ? `likes:${notification.actionUrl}`
      : `notification:${notification.id}`;
    const existing = groups.get(key);
    if (!existing) {
      groups.set(key, {
        ...notification,
        memberIds: [notification.id],
        actorCount: 1,
      });
      actors.set(
        key,
        new Set([
          notification.actorUserId ||
            notification.actorUserName ||
            notification.id,
        ])
      );
    } else {
      if (!existing.memberIds.includes(notification.id))
        existing.memberIds.push(notification.id);
      existing.read = existing.read && notification.read;
      actors
        .get(key)!
        .add(
          notification.actorUserId ||
            notification.actorUserName ||
            notification.id
        );
      existing.actorCount = actors.get(key)!.size;
    }
  }
  return [...groups.values()];
}

export function countUnreadNotificationGroups(
  notifications: Notification[]
): number {
  return groupFeedNotifications(notifications).filter((item) => !item.read)
    .length;
}
