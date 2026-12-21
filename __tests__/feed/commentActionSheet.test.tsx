import React from "react";
import { act, create } from "react-test-renderer";
import { CommentActionSheet } from "../../src/features/feed/components/CommentActionSheet";

jest.mock("../../src/components/AppSheet/AppSheet", () => ({
  AppSheet: ({ payload }: any) => payload.children,
}));
jest.mock("../../src/atoms", () => ({ Button: "ActionButton" }));

test.each([true, false])(
  "shows only ownership-appropriate comment actions (owner=%s)",
  async (owner) => {
    const edit = jest.fn(),
      remove = jest.fn(),
      report = jest.fn(),
      close = jest.fn();
    let tree: any;
    await act(async () => {
      tree = create(
        <CommentActionSheet
          visible
          isOwner={owner}
          onClose={close}
          onCopy={jest.fn()}
          onReply={jest.fn()}
          onEdit={edit}
          onDelete={remove}
          onReport={report}
        />
      );
    });
    const buttons = tree.root.findAllByType("ActionButton");
    const titles = buttons.map((button: any) => button.props.title);
    expect(titles).toEqual(
      owner
        ? ["Edit", "Delete", "Reply", "Copy text"]
        : ["Report", "Reply", "Copy text"]
    );
    await act(async () => buttons[0].props.onPress());
    expect(owner ? edit : report).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
    await act(async () => tree.unmount());
  }
);
