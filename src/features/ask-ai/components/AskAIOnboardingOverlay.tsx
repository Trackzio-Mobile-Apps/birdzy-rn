import React from "react";
import {
  Modal,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { Text } from "../../../atoms";
import { ASK_AI_STRINGS } from "../../../config/strings/ask-ai.strings";
import { useTheme } from "../../../hooks/useTheme";
import { spacing } from "../../../design-system/spacing";

type Props = {
  visible: boolean;
  step: 0 | 1;
  onNext: () => void;
  onDismiss: () => void;
};

export function AskAIOnboardingOverlay({
  visible,
  step,
  onNext,
  onDismiss,
}: Props) {
  const theme = useTheme();
  const copy = ASK_AI_STRINGS.onboarding;
  const isLast = step === 1;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
    >
      <TouchableWithoutFeedback onPress={onDismiss}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.card,
                {
                  backgroundColor: theme.colors.surfacePrimary,
                  borderColor: theme.colors.border0,
                },
              ]}
            >
              <Text variant="title" weight="semibold">
                {isLast ? copy.imageTitle : copy.textTitle}
              </Text>
              <Text color="textSecondary" style={styles.body}>
                {isLast ? copy.imageBody : copy.textBody}
              </Text>
              <View style={styles.actions}>
                <TouchableOpacity onPress={onDismiss} hitSlop={8}>
                  <Text color="textSecondary">Skip</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={isLast ? onDismiss : onNext}
                  style={[
                    styles.cta,
                    { backgroundColor: theme.colors.surfaceBrand },
                  ]}
                >
                  <Text weight="semibold" style={{ color: theme.colors.onPrimary }}>
                    {isLast ? copy.gotIt : copy.next}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
    padding: spacing[4],
    paddingBottom: 120,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: spacing[4],
    gap: spacing[2],
  },
  body: {
    marginTop: 4,
  },
  actions: {
    marginTop: spacing[3],
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cta: {
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
});
