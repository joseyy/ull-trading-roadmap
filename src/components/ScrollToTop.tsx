import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Reset scroll on route change — but not on hash-only changes, since the map
 * uses the hash for node focus and the phases page uses it for anchors. Both
 * would jump to the top for no reason.
 */
export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
