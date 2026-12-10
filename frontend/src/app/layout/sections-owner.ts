import { ActivatedRouteSnapshot, Route } from '@angular/router';

export function sectionsOwner(snapshot: ActivatedRouteSnapshot): Route | null {
  for (let route: ActivatedRouteSnapshot | null = snapshot; route; route = route.firstChild) {
    if (route.data['sections'] && route.routeConfig) {
      return route.routeConfig;
    }
  }
  return null;
}
