import { useEffect, useRef, useState } from "react";

// Clamps the caption to 2 lines. If the caption is long,
// a "more" button appears which expands the full caption.
function Caption({ username, caption, className = "" }) {
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);
  const textRef = useRef(null);

  // When a new caption arrives, return to the clamped state again.
  useEffect(() => {
    setExpanded(false);
  }, [caption]);

  // Check whether the clamped caption is longer than the available space.
  useEffect(() => {
    const element = textRef.current;
    if (!element) {
      setOverflowing(false);
      return;
    }

    function checkOverflow() {
      if (expanded) return;
      setOverflowing(element.scrollHeight > element.clientHeight + 1);
    }

    checkOverflow();
    const observer = new ResizeObserver(checkOverflow);
    observer.observe(element);
    window.addEventListener("resize", checkOverflow);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", checkOverflow);
    };
  }, [caption, username, expanded]);

  return (
    <div className={className}>
      <p
        ref={textRef}
        className={`break-words ${expanded ? "" : "line-clamp-2"}`}
      >
        <b>{username}</b> {caption}
      </p>
      {overflowing && (
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          className="mt-0.5 text-[13px] font-bold text-muted hover:text-brand dark:text-night-muted dark:hover:text-brand"
          aria-expanded={expanded}
        >
          {expanded ? "less" : "more"}
        </button>
      )}
    </div>
  );
}

export default Caption;
