import React, {useSyncExternalStore} from 'react';

const subscribe = listener => {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
};
export function useRoute() {
  return useSyncExternalStore(subscribe, () => location.hash.slice(1) || '/');
}
export function usePathname() { return useRoute().split('?')[0]; }
export function useParams() { return {id: usePathname().split('/')[2]}; }
export function useSearchParams() { return new URLSearchParams(useRoute().split('?')[1]); }
export function useRouter() { return {push: href => { location.hash = href; }}; }
export default function Link({href, children, ...props}) {
  return <a href={'#'+href} {...props}>{children}</a>;
}
