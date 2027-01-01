import { useEffect, useRef, useState } from "react";

// Caption ko 2 lines tak clamp karta hai. Agar caption lamba ho to
// "more" button dikhta hai jo poori caption khol deta hai.
function Caption({ username, caption, className = "" }) {
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);
  const textRef = useRef(null);

  // Naya caption aaye to dobara clamp ki hui halat par wapas aa jao.
  useEffect(() => {
    setExpanded(false);
  }, [caption]);

  // Check karo ke clamped caption available jagah se lambi hai ya nahi.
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
