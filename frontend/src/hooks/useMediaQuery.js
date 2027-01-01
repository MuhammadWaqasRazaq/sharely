import { useEffect, useState } from "react";

// A small hook to use any CSS media query in React.
// For example: useMediaQuery("(max-width: 768px)") returns true on mobile.
// For layout-changing logic (like chat list vs chat window in Messages),
// JS also needs to know whether the screen is small or large.
function useMediaQuery(query) {
  const [matches, setMatches] = useState(() =>
    typeof window === "undefined" ? false : window.matchMedia(query).matches
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia(query);

    // Keep the state fresh when the screen size changes.
    function handleChange(event) {
      setMatches(event.matches);
    }

    setMatches(mediaQuery.matches);
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [query]);

  return matches;
}

export default useMediaQuery;
