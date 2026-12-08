import blogShoppingImg from '../assets/images/blog_react_shopping_1796652835000.jpg';
import blogGamerImg from '../assets/images/blog_react_gamer_1796652835817.jpg';
import blogFreelancerImg from '../assets/images/blog_react_freelancer_1796652837686.jpg';
import blogTravelImg from '../assets/images/blog_react_travel_1796652837597.jpg';
import blogFriendsImg from '../assets/images/blog_react_friends_1796652838764.jpg';
import blogStudioImg from '../assets/images/blog_react_studio_1796652840664.jpg';

const BUNDLED_ASSETS: Record<string, string> = {
  '/src/assets/images/blog_react_shopping_1796652835000.jpg': blogShoppingImg,
  '/src/assets/images/blog_react_gamer_1796652835817.jpg': blogGamerImg,
  '/src/assets/images/blog_react_freelancer_1796652837686.jpg': blogFreelancerImg,
  '/src/assets/images/blog_react_travel_1796652837597.jpg': blogTravelImg,
  '/src/assets/images/blog_react_friends_1796652838764.jpg': blogFriendsImg,
  '/src/assets/images/blog_react_studio_1796652840664.jpg': blogStudioImg,
};

/**
 * Resolves stored /src/assets/images/... paths to Vite-bundled asset URLs
 * so images load reliably in both dev middleware and production dist builds.
 */
export function resolveAssetUrl(raw?: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return BUNDLED_ASSETS[trimmed] ?? trimmed;
}

export function isSafeHttpUrl(raw?: string): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export {
  blogShoppingImg,
  blogGamerImg,
  blogFreelancerImg,
  blogTravelImg,
  blogFriendsImg,
  blogStudioImg,
};
