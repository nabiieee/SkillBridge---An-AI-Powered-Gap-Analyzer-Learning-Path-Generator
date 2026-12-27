import { createContext, useCallback, useContext, useEffect, useState } from "react";

const RouterContext = createContext({
  path: "/",
  routeState: null,
  navigate: () => {},
});

function normalizePath(pathname) {
  if (!pathname || pathname === "/") return "/";
  return pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
}

export function RouterProvider({ children }) {
  const [locationState, setLocationState] = useState(() => ({
    path: normalizePath(window.location.pathname),
    routeState: window.history.state?.customState ?? null,
  }));

  useEffect(() => {
    const handlePopState = (event) => {
      setLocationState({
        path: normalizePath(window.location.pathname),
        routeState: event.state?.customState ?? null,
      });
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const navigate = useCallback((to, options = {}) => {
    const nextPath = normalizePath(to);
    const nextState = options.state ?? null;
    if (options.replace) {
      window.history.replaceState({ customState: nextState }, "", nextPath);
    } else {
      window.history.pushState({ customState: nextState }, "", nextPath);
    }
    setLocationState({ path: nextPath, routeState: nextState });
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  return (
    <RouterContext.Provider value={{ path: locationState.path, routeState: locationState.routeState, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter() {
  return useContext(RouterContext);
}

export function Link({ to, className = "", children, onClick, ...rest }) {
  const { navigate } = useRouter();

  function handleClick(event) {
    if (onClick) onClick(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    navigate(to);
  }

  return (
    <a href={to} onClick={handleClick} className={className} {...rest}>
      {children}
    </a>
  );
}
