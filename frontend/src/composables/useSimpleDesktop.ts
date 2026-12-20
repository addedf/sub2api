import { computed, inject, onScopeDispose, provide, watchEffect, type ComputedRef, type InjectionKey } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { DEFAULT_SITE_THEME, useSiteTheme } from './useSiteTheme'

const desktopKey: InjectionKey<ComputedRef<boolean>> = Symbol('simple-desktop')
const disabled = computed(() => false)

export function isSimpleDesktopPage(
  route: Pick<RouteLocationNormalizedLoaded, 'path' | 'name' | 'meta'>,
  auth: { isAdmin: boolean; isObserver: boolean },
  homeContent?: string | null
) {
  if (auth.isAdmin || auth.isObserver || route.meta.requiresAdmin) return false
  if (/^\/(?:admin|setup)(?:\/|$)/i.test(route.path)) return false
  return route.name !== 'Home' || !homeContent?.trim()
}

export function useSimpleDesktop() {
  return inject(desktopKey, disabled)
}

/** One decision for both layout components and overlays teleported to body. */
export function provideSimpleDesktop(eligible: ComputedRef<boolean>) {
  const wide = useMediaQuery('(min-width: 1024px)')
  const enabled = computed(() => wide.value && eligible.value)
  const { preset, renderedTheme } = useSiteTheme()
  provide(desktopKey, enabled)
  const classes = document.body.classList
  watchEffect(() => {
    const theme = renderedTheme.value
    classes.toggle('simple-desktop', enabled.value)
    classes.toggle('simple-coral', enabled.value && !preset.value && theme.theme_primary === DEFAULT_SITE_THEME.theme_primary)
    classes.toggle('simple-warm', enabled.value && !preset.value && theme.theme_neutral === DEFAULT_SITE_THEME.theme_neutral)
  })
  onScopeDispose(() => classes.remove('simple-desktop', 'simple-coral', 'simple-warm'))
}
