import React from "react";
import { View, StyleSheet } from "react-native";
import { AppSheet } from "../../../components/AppSheet/AppSheet";
import { Button } from "../../../atoms";

type Props = {
  visible: boolean;
  onClose: () => void;
  onReply: () => void;
  onCopy: () => void;
  isOwner?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  onReport?: () => void;
};

export function CommentActionSheet({
  visible,
  onClose,
  onReply,
  onCopy,
  isOwner = false,
  onEdit,
  onDelete,
  onReport,
}: Props) {
  return (
    <AppSheet
      visible={visible}
      onClose={onClose}
      type="custom"
      payload={{
        title: "Comment actions",
        height: isOwner ? "48%" : "40%",
        children: (
          <View style={styles.actions}>
            {isOwner && onEdit ? (
              <Button
                title="Edit"
                fullWidth
                onPress={() => {
                  onClose();
                  onEdit();
                }}
              />
            ) : null}
            {isOwner && onDelete ? (
              <Button
                title="Delete"
                variant="outline"
                fullWidth
                onPress={() => {
                  onClose();
                  onDelete();
                }}
              />
            ) : null}
            {!isOwner && onReport ? (
              <Button
                title="Report"
                variant="outline"
                fullWidth
                onPress={() => {
                  onClose();
                  onReport();
                }}
              />
            ) : null}
            <Button
              title="Reply"
              fullWidth
              onPress={() => {
                onReply();
                onClose();
              }}
            />
            <Button
              title="Copy text"
              fullWidth
              variant="outline"
              onPress={() => {
                onCopy();
                onClose();
              }}
            />
          </View>
        ),
      }}
    />
  );
}

const styles = StyleSheet.create({ actions: { gap: 12, paddingVertical: 12 } });
