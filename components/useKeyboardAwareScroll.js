import { useCallback, useEffect, useRef, useState } from "react";
import { Dimensions, Keyboard, Platform } from "react-native";

// Extra space kept between the focused input and the top of the keyboard.
// Android needs a bit more headroom: coordinates from the keyboard metrics and
// from measureInWindow are measured against slightly different origins.
const DEFAULT_EXTRA_OFFSET = Platform.OS === "android" ? 64 : 28;

/**
 * Keeps the focused TextInput visible above the soft keyboard.
 *
 * Usage:
 *   const { scrollRef, onInputFocus, onScroll, scrollEventThrottle, keyboardHeight } =
 *     useKeyboardAwareScroll();
 *
 *   <ScrollView
 *     ref={scrollRef}
 *     onScroll={onScroll}
 *     scrollEventThrottle={scrollEventThrottle}
 *     contentContainerStyle={[styles.content, { paddingBottom: 40 + keyboardHeight }]}
 *   >
 *     <TextInput ref={inputRef} onFocus={() => onInputFocus(inputRef)} />
 *   </ScrollView>
 *
 * The extra bottom padding matters: it guarantees the ScrollView can actually
 * scroll far enough for the input to clear the keyboard.
 */
export default function useKeyboardAwareScroll(
  extraScrollHeight = DEFAULT_EXTRA_OFFSET,
) {
  const scrollRef = useRef(null);
  const offsetRef = useRef(0);
  const focusedRef = useRef(null);
  const timersRef = useRef([]);
  const keyboardHeightRef = useRef(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const scrollFocusedIntoView = useCallback(() => {
    const input = focusedRef.current?.current;
    const scroll = scrollRef.current;
    if (!input || !scroll || typeof input.measureInWindow !== "function") {
      return;
    }

    input.measureInWindow((x, y, width, height) => {
      const metrics =
        typeof Keyboard.metrics === "function" ? Keyboard.metrics() : null;
      const screenHeight = Dimensions.get("window").height;

      // Where the keyboard starts, in screen coordinates.
      let keyboardTop = screenHeight;
      if (metrics && metrics.height > 0 && metrics.screenY > 0) {
        keyboardTop = metrics.screenY;
      } else if (keyboardHeightRef.current > 0) {
        keyboardTop = screenHeight - keyboardHeightRef.current;
      }

      const overflow = y + height - (keyboardTop - extraScrollHeight);
      if (overflow > 0) {
        scroll.scrollTo({
          y: offsetRef.current + overflow + 8,
          animated: true,
        });
      }
    });
  }, [extraScrollHeight]);

  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", (e) => {
      const height = e?.endCoordinates?.height ?? 0;
      keyboardHeightRef.current = height;
      setKeyboardHeight(height);

      // The window resize and the extra content padding land a frame or two
      // after the event, so scroll twice: once early, once after settling.
      clearTimers();
      timersRef.current = [
        setTimeout(scrollFocusedIntoView, 100),
        setTimeout(scrollFocusedIntoView, 350),
      ];
    });

    const hideSub = Keyboard.addListener("keyboardDidHide", () => {
      clearTimers();
      keyboardHeightRef.current = 0;
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
      clearTimers();
    };
  }, [scrollFocusedIntoView]);

  // Call from the focused input's onFocus (also handles switching fields
  // while the keyboard is already open, when keyboardDidShow won't fire).
  const onInputFocus = useCallback(
    (inputRef) => {
      focusedRef.current = inputRef;
      clearTimers();
      timersRef.current = [setTimeout(scrollFocusedIntoView, 320)];
    },
    [scrollFocusedIntoView],
  );

  const onScroll = useCallback((e) => {
    offsetRef.current = e.nativeEvent?.contentOffset?.y ?? 0;
  }, []);

  return {
    scrollRef,
    onInputFocus,
    onScroll,
    scrollEventThrottle: 16,
    keyboardHeight,
    scrollFocusedIntoView,
  };
}
