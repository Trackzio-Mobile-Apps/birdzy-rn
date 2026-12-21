import AsyncStorage from "@react-native-async-storage/async-storage";
import { getSessionCount } from "../../src/services/session/session.service";
import { checkNotificationPermission } from "../../src/services/permissions";
import {
  shouldShowSubscriptionModal,
  shouldShowNotificationModal,
} from "../../src/services/session/sessionModalOrchestrator.service";

jest.mock("../../src/services/session/session.service", () => ({ getSessionCount: jest.fn() }));
jest.mock("../../src/services/permissions", () => ({ checkNotificationPermission: jest.fn() }));
jest.mock("../../src/services/remoteConfig", () => ({ getRemoteConfigValue: () => 5 }));

beforeEach(async () => {
  await AsyncStorage.clear();
  (checkNotificationPermission as jest.Mock).mockResolvedValue({ granted: false, blocked: false });
});
test.each([1, 3, 6, 8, 11])("does not schedule acquisition popups on open %i", async open => {
  (getSessionCount as jest.Mock).mockResolvedValue(open);
  expect(await shouldShowSubscriptionModal(false)).toBe(false);
  expect(await shouldShowNotificationModal()).toBe(false);
});
test.each([2, 7, 12, 17])("schedules acquisition popups on open %i", async open => {
  (getSessionCount as jest.Mock).mockResolvedValue(open);
  expect(await shouldShowSubscriptionModal(false)).toBe(true);
  expect(await shouldShowNotificationModal()).toBe(true);
  expect(await shouldShowSubscriptionModal(true)).toBe(false);
});
test("denied notifications can use the settings CTA; granted permissions suppress the popup", async () => {
  (getSessionCount as jest.Mock).mockResolvedValue(2);
  (checkNotificationPermission as jest.Mock).mockResolvedValue({ granted: false, blocked: true });
  expect(await shouldShowNotificationModal()).toBe(true);
  (checkNotificationPermission as jest.Mock).mockResolvedValue({ granted: true });
  expect(await shouldShowNotificationModal()).toBe(false);
});
