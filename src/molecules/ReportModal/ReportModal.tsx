/**
 * Report Modal — Figma-aligned layout for post and bird reports.
 */

import { CloseIcon } from "@/components/shared/CloseIcon";
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  TextInput,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  InputAccessoryView,
} from "react-native";
import { useTheme } from "../../hooks/useTheme";
import { UI_COLORS } from "../../constants/colorConstants";
import { Text } from "../../atoms";
import { Button } from "../../atoms";
import { MODAL_STRINGS } from "../../config/strings/modals.strings";
import { COMMON_STRINGS } from "../../config/strings/common.strings";
import { FONTS } from "../../common/typography";
import { dismissKeyboardSmooth } from "../../utils/dismissKeyboardSmooth";
import { getPopupChromeStyle } from "../../design-system/modalTokens";

const REPORT_INPUT_ACCESSORY_ID = "reportModalInputAccessory";
const MESSAGE_LABEL = "Message";

/** Brief pause after keyboard hide — avoids parent KeyboardAvoidingView keeping bottom inset. */
const KEYBOARD_LAYOUT_SETTLE_MS = 80;
/** Keep parent keyboard avoidance disabled briefly after close (see BirdDetailsScreen). */
export const REPORT_MODAL_KEYBOARD_COOLDOWN_MS = 450;

const POST_COPY = MODAL_STRINGS.modals.reportPost;
const BIRD_COPY = MODAL_STRINGS.modals.reportBird;

export type ReportModalVariant = "post" | "bird" | "mushroom";

export interface ReportModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit?: (message: string) => void | Promise<void>;
  birdName?: string;
  /** @deprecated Prefer birdName */
  plantName?: string;
  /** Override title (e.g. "Report this post" for feed). */
  title?: string;
  /** Override description. */
  description?: string;
  /** Override input placeholder. */
  placeholder?: string;
  /** Override submit button label. */
  submitLabel?: string;
  /** Preset copy for post vs bird report flows. `"mushroom"` is a deprecated alias for `"bird"`. */
  variant?: ReportModalVariant;
  /** When false, submit works with an empty message (e.g. block user). */
  requireMessage?: boolean;
  initialMessage?: string;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  visible,
  onClose,
  onSubmit,
  birdName: _birdName,
  plantName: _plantName,
  title: titleProp,
  description: descriptionProp,
  placeholder: placeholderProp,
  submitLabel: submitLabelProp,
  variant = "bird",
  requireMessage = true,
  initialMessage = "",
}) => {
  const theme = useTheme();
  const colors = theme.colors;
  const [message, setMessage] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const textInputRef = useRef<TextInput>(null);

  const preset = variant === "post" ? POST_COPY : BIRD_COPY;
  const title = titleProp ?? preset.title;
  const description = descriptionProp ?? preset.description;
  const placeholder = placeholderProp ?? preset.placeholder;
  const submitLabel = submitLabelProp ?? preset.submitButton;

  useEffect(() => {
    setSubmitError(null);
    if (visible) setMessage(initialMessage);
    if (!visible) {
      setMessage("");
      setIsSubmitting(false);
      setKeyboardVisible(false);
    }
  }, [visible, initialMessage]);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const showSub = Keyboard.addListener(showEvent, () => {
      setKeyboardVisible(true);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleSubmit = async () => {
    const trimmed = message.trim();
    if (isSubmitting || (requireMessage && !trimmed)) return;
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      textInputRef.current?.blur();
      await dismissKeyboardSmooth();
      await new Promise((resolve) =>
        setTimeout(resolve, KEYBOARD_LAYOUT_SETTLE_MS)
      );
      await Promise.resolve(onSubmit?.(trimmed));
      setMessage("");
      await new Promise((resolve) =>
        setTimeout(resolve, KEYBOARD_LAYOUT_SETTLE_MS)
      );
      onClose();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Could not save. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = async () => {
    if (isSubmitting) return;
    textInputRef.current?.blur();
    await dismissKeyboardSmooth();
    await new Promise((resolve) =>
      setTimeout(resolve, KEYBOARD_LAYOUT_SETTLE_MS)
    );
    setMessage("");
    onClose();
  };

  const dismissKeyboard = () => {
    textInputRef.current?.blur();
    Keyboard.dismiss();
  };

  const handleBackdropPress = () => {
    if (keyboardVisible) {
      dismissKeyboard();
      return;
    }
    void handleClose();
  };

  const keyboardAccessory =
    Platform.OS === "ios" ? (
      <InputAccessoryView nativeID={REPORT_INPUT_ACCESSORY_ID}>
        <View
          style={[
            styles.inputAccessoryBar,
            {
              backgroundColor: colors.surfaceSecondary,
              borderTopColor: colors.border,
            },
          ]}
        >
          <TouchableOpacity
            onPress={dismissKeyboard}
            style={styles.inputAccessoryDone}
            accessibilityRole="button"
            accessibilityLabel={COMMON_STRINGS.buttons.done}
          >
            <Text
              variant="body"
              size="medium"
              weight="semibold"
              style={{ color: colors.primary }}
            >
              {COMMON_STRINGS.buttons.done}
            </Text>
          </TouchableOpacity>
        </View>
      </InputAccessoryView>
    ) : null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        void handleClose();
      }}
      statusBarTranslucent
      presentationStyle="overFullScreen"
    >
      <KeyboardAvoidingView
        style={[styles.container, { zIndex: 9998, elevation: 9998 }]}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 24 : 0}
      >
        <TouchableWithoutFeedback onPress={handleBackdropPress}>
          <View
            style={[
              styles.backdrop,
              {
                // Figma 1453:535685 — 60% black scrim in light mode.
                backgroundColor:
                  theme.mode === "dark" ? colors.overlay : "rgba(0,0,0,0.6)",
              },
            ]}
          />
        </TouchableWithoutFeedback>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            keyboardVisible && styles.scrollContentKeyboardOpen,
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={
            Platform.OS === "ios" ? "interactive" : "on-drag"
          }
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              styles.modalContent,
              getPopupChromeStyle(theme),
              // Figma 11698:78483 — 16pt radius, 1pt border-secondary outline.
              {
                borderRadius: 16,
                borderWidth: 1,
                borderColor: colors.borderSecondary,
                overflow: "hidden",
              },
            ]}
          >
            <TouchableOpacity
              onPress={() => {
                void handleClose();
              }}
              style={[
                styles.closeButton,
                {
                  backgroundColor: colors.surfacePrimary,
                  borderColor: colors.border0,
                },
              ]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <CloseIcon
                isDark={theme.mode === "dark"}
                variant="plain"
                size={10}
              />
            </TouchableOpacity>

            <View style={styles.body}>
              <Text
                variant="headline"
                size="medium"
                weight="bold"
                style={[styles.title, { color: colors.textPrimary }]}
              >
                {title}
              </Text>

              <Text
                variant="body"
                size="small"
                style={[styles.description, { color: colors.textSecondary }]}
              >
                {description}
              </Text>

              <Text
                weight="medium"
                style={[styles.fieldLabel, { color: colors.textPrimary }]}
              >
                {MESSAGE_LABEL}
              </Text>
              {submitError ? <Text accessibilityRole="alert" style={{ color: colors.textPrimary }}>{submitError}</Text> : null}
              <TextInput
                ref={textInputRef}
                accessibilityLabel={MESSAGE_LABEL}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: colors.surfacePrimary,
                    color: colors.textPrimary,
                    borderColor: colors.border0,
                  },
                ]}
                // The visible "Message" label replaces a duplicate placeholder.
                placeholder={
                  placeholder === MESSAGE_LABEL ? undefined : placeholder
                }
                placeholderTextColor={colors.textTertiary}
                multiline
                numberOfLines={6}
                value={message}
                onChangeText={setMessage}
                textAlignVertical="top"
                inputAccessoryViewID={
                  Platform.OS === "ios" ? REPORT_INPUT_ACCESSORY_ID : undefined
                }
                blurOnSubmit
                returnKeyType="done"
              />

              <Button
                title={submitLabel}
                variant="primary"
                size="large"
                fullWidth
                onPress={handleSubmit}
                textStyle={styles.submitText}
                disabled={isSubmitting || (requireMessage && !message.trim())}
                loading={isSubmitting}
                style={styles.submitButton}
              />
            </View>
          </View>
        </ScrollView>
        {keyboardAccessory}
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  scrollContentKeyboardOpen: {
    justifyContent: "flex-start",
    paddingTop: 48,
  },
  inputAccessoryBar: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  inputAccessoryDone: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  modalContent: {
    width: "100%",
    maxWidth: 335,
    position: "relative",
    shadowColor: UI_COLORS.SHADOW,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 12,
  },
  // Figma 11698:78484 "Button-Icon": 24pt outlined circle, top/right 16.
  closeButton: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 24,
    height: 24,
    borderRadius: 24,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 2,
  },
  // Header 20/20/16 padding, body 4, footer 16/20 (Figma dialog sections).
  body: {
    paddingTop: 20,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  title: {
    textAlign: "left",
    fontFamily: FONTS.bold,
    fontSize: 20,
    lineHeight: 28,
    marginBottom: 8,
    paddingRight: 32,
  },
  description: {
    textAlign: "left",
    fontFamily: FONTS.regular,
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 20,
  },
  fieldLabel: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  textInput: {
    height: 100,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    fontFamily: FONTS.regular,
    fontSize: 16,
    lineHeight: 24,
    textAlignVertical: "top",
    marginBottom: 20,
  },
  submitButton: {
    marginBottom: 0,
    minHeight: 44,
    paddingVertical: 10,
    borderRadius: 24,
  },
  submitText: {
    fontFamily: FONTS.medium,
    fontSize: 16,
    lineHeight: 24,
  },
});
