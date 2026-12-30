import { useEffect, useState } from "react";

// Kisi bhi CSS media query ko React mein use karne ka chota hook.
// Maslan: useMediaQuery("(max-width: 768px)") mobile par true deta hai.
// Layout badalne wale kaam (jaise Messages mein chat list vs chat window)
// ke liye JS ko bhi pata hona chahiye ke screen choti hai ya bari.
function useMediaQuery(query) {
  const [matches, setMatches] = useState(() =>
    typeof window === "undefined" ? false : window.matchMedia(query).matches
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia(query);

    // Screen size badalne par state taza rakho.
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
