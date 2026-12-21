import {
  groupFeedNotifications,
  countUnreadNotificationGroups,
} from "../../src/features/notifications/groupFeedNotifications";
import {
  useNotificationsStore,
  type Notification,
} from "../../src/features/notifications/notifications.store";

const like = (
  id: string,
  actor: string,
  post = "p1",
  read = false
): Notification => ({
  id,
  actorUserId: actor,
  actorUserName: actor,
  title: `${actor} liked your post`,
  body: "",
  type: "success",
  read,
  timestamp: `2026-12-19T04:00:0${id}.000Z`,
  actionUrl: `post:${post}`,
  feedActivityType: "like",
});
test("groups likes by post and unique actor, preserving newest context and all read IDs", () => {
  const rows = [
    like("1", "A"),
    like("2", "A"),
    like("3", "B", "p1", true),
    like("4", "C", "p2"),
  ];
  const groups = groupFeedNotifications(rows);
  expect(groups).toHaveLength(2);
  expect(groups[1]).toMatchObject({
    actorUserName: "B",
    actorCount: 2,
    memberIds: ["3", "2", "1"],
    read: false,
  });
  expect(countUnreadNotificationGroups(rows)).toBe(2);
  expect(rows[0].read).toBe(false);
});
test("comments and likes without a post target stay separate", () => {
  const row = like("1", "A");
  expect(
    groupFeedNotifications([
      row,
      { ...row, id: "2", feedActivityType: "comment" },
      { ...row, id: "3", actionUrl: undefined },
    ])
  ).toHaveLength(3);
});
test("opening a group marks all members read; a newly arrived like makes only its group unread", () => {
  const store = useNotificationsStore.getState();
  store.setOwner("group-test");
  useNotificationsStore.setState({
    notifications: [like("1", "A"), like("2", "B")],
    unreadCount: 1,
  });
  store.markManyAsRead(["1", "2"]);
  expect(useNotificationsStore.getState().unreadCount).toBe(0);
  store.setNotificationsFromFirestore(
    ["1", "2", "3"].map((id) => ({
      id,
      type: "like",
      actorUserId: id,
      actorUserName: id,
      postId: "p1",
      createdAt: null,
    }))
  );
  expect(useNotificationsStore.getState().unreadCount).toBe(1);
  expect(
    useNotificationsStore.getState().notifications.filter((row) => row.read)
  ).toHaveLength(2);
});
