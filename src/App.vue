<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import LinearWaveCalculator from './calculators/waves/linear-wave/LinearWaveCalculator.vue'
import ShoalingRefractionCalculator from './calculators/waves/shoaling-refraction/ShoalingRefractionCalculator.vue'
import StokesDriftCalculator from './calculators/waves/stokes-drift/StokesDriftCalculator.vue'
import WindHolthuijsenCalculator from './calculators/waves/wind-holthuijsen/WindHolthuijsenCalculator.vue'
import WindCarterCalculator from './calculators/waves/wind-carter/WindCarterCalculator.vue'
import CycloneWavesCalculator from './calculators/waves/cyclone-waves/CycloneWavesCalculator.vue'
import RemainingCalculator, { type RemainingId } from './calculators/RemainingCalculator.vue'
import HomePage from './pages/HomePage.vue'
import ResourcesPage from './pages/ResourcesPage.vue'
import ExtremeWavesCalculator from './calculators/waves/extreme-waves/ExtremeWavesCalculator.vue'
import EurotopCalculator from './calculators/engineering/eurotop/EurotopCalculator.vue'
import BattjesGroenendijkCalculator from './calculators/waves/battjes-groenendijk/BattjesGroenendijkCalculator.vue'
import TheorySelectionCalculator from './calculators/waves/theory-selection/TheorySelectionCalculator.vue'
import { trackCalculatorView } from './analytics'
import { isPageId, isPreviewPage, pageDescription, pagePath, pageTitles, type PageId } from './routes'

type CalculatorId = PageId
const activeCalculator = ref<CalculatorId | null>('home')
type Menu = 'waves' | 'sediment' | 'runup' | 'engineering' | 'additional'
type Folder = 'eurotop' | 'transmission'
const openMenu = ref<Menu | null>(null)
const openFolder = ref<Folder | null>(null)
const navigation = ref<HTMLElement>()
const main = ref<HTMLElement>()
const preview = ref(false)
const base = import.meta.env.BASE_URL
const hrefFor = (id: CalculatorId) => `${pagePath(id, base)}${preview.value ? '?preview=1' : ''}`

function closeMenus() {
  openMenu.value = null
  openFolder.value = null
}

function toggleMenu(menu: Menu) {
  openMenu.value = openMenu.value === menu ? null : menu
  openFolder.value = null
}

function toggleFolder(folder: Folder) {
  openFolder.value = openFolder.value === folder ? null : folder
}

function dismissOutsideNavigation(event: PointerEvent) {
  if (openMenu.value && event.target instanceof Node && !navigation.value?.contains(event.target)) closeMenus()
}

function dismissWithEscape(event: KeyboardEvent) {
  if (!openMenu.value) return
  event.preventDefault()
  const id = openFolder.value ?? openMenu.value
  if (openFolder.value) openFolder.value = null
  else closeMenus()
  navigation.value?.querySelector<HTMLButtonElement>(`[aria-controls="nav-${id}"]`)?.focus()
}

function selectCalculator(id: CalculatorId) {
  if (activeCalculator.value !== id || `${location.pathname}${location.search}` !== hrefFor(id) || location.hash) {
    history.pushState(null, '', hrefFor(id))
  }
  activeCalculator.value = id
  updateMetadata(id)
  closeMenus()
  main.value?.focus({ preventScroll: true })
  window.scrollTo({ top: 200, behavior: 'smooth' })
}
function updateMetadata(id:CalculatorId){
  const title=pageTitles[id]
  document.title=`${title}${id==='home'?'':' | Marine Calculators'}`
  const description=pageDescription(id)
  document.querySelector('meta[name="description"]')?.setAttribute('content',description)
  document.querySelector('meta[name="robots"]')?.setAttribute('content', preview.value || isPreviewPage(id) ? 'noindex,follow' : 'index,follow,max-image-preview:large')
  const canonicalBase = new URL(import.meta.env.VITE_SITE_URL || 'https://rippleforecast.com/calculator/')
  const canonical = new URL(id === 'home' ? '' : `${id}/`, canonicalBase).href
  document.querySelector('link[rel="canonical"]')?.setAttribute('href',canonical)
  document.querySelector('meta[property="og:url"]')?.setAttribute('content',canonical)
  document.querySelector('meta[property="og:title"]')?.setAttribute('content',document.title)
  document.querySelector('meta[property="og:description"]')?.setAttribute('content',description)
  trackCalculatorView(id,title)
}
function syncLocation() {
  closeMenus()
  preview.value = new URLSearchParams(location.search).get('preview') === '1'
  const legacy = location.hash.slice(1)
  if (legacy === 'overtopping' || isPageId(legacy)) {
    const id = legacy === 'overtopping' ? 'eurotop-smooth' : legacy as PageId
    history.replaceState(null, '', hrefFor(id))
    activeCalculator.value = isPreviewPage(id) && !preview.value ? null : id
    if (activeCalculator.value) updateMetadata(id)
    else document.title = 'Page not found | Marine Calculators'
    return
  }
  const path = location.pathname.startsWith(base) ? location.pathname.slice(base.length).replace(/\/$/, '') : null
  const id = path === '' ? 'home' : path
  activeCalculator.value = id && isPageId(id) && (preview.value || !isPreviewPage(id)) ? id : null
  if (activeCalculator.value) updateMetadata(activeCalculator.value)
  else document.title = 'Page not found | Marine Calculators'
}
onMounted(() => {
  syncLocation()
  window.addEventListener('popstate', syncLocation)
  window.addEventListener('hashchange', syncLocation)
  document.addEventListener('pointerdown', dismissOutsideNavigation)
})
onUnmounted(() => {
  window.removeEventListener('popstate', syncLocation)
  window.removeEventListener('hashchange', syncLocation)
  document.removeEventListener('pointerdown', dismissOutsideNavigation)
})
</script>

<template>
  <header class="site-header">
    <div class="banner">
      <img :src="`${base}images/howth-panorama.jpg`" alt="Panoramic coastal view from Howth" />
      <div class="banner-title">Marine Calculators</div>
      <img class="orcas-banner-logo" :src="`${base}images/orcas-logo.png`" alt="ORCAS Consulting" />
    </div>
    <nav ref="navigation" aria-label="Primary navigation" @keydown.esc="dismissWithEscape">
      <a class="nav-link" :class="{ active: activeCalculator === 'home' }" :href="hrefFor('home')" @click.exact.prevent="selectCalculator('home')">Home</a>
      <div class="nav-menu" :class="{ 'nav-menu-open': openMenu === 'waves' }">
        <button type="button" aria-controls="nav-waves" :aria-expanded="openMenu === 'waves'" @click="toggleMenu('waves')">Waves <span aria-hidden="true">▾</span></button>
        <div v-show="openMenu === 'waves'" id="nav-waves" class="nav-dropdown">
          <a :href="hrefFor('linear-wave')" @click.exact.prevent="selectCalculator('linear-wave')">Linear Wave Theory</a>
          <a :href="hrefFor('shoaling-refraction')" @click.exact.prevent="selectCalculator('shoaling-refraction')">Wave Shoaling and Refraction</a>
          <a :href="hrefFor('stokes-drift')" @click.exact.prevent="selectCalculator('stokes-drift')">Stokes Drift</a>
          <a :href="hrefFor('wind-holthuijsen')" @click.exact.prevent="selectCalculator('wind-holthuijsen')">Wind Waves (Holthuijsen, 2006)</a>
          <a :href="hrefFor('wind-carter')" @click.exact.prevent="selectCalculator('wind-carter')">Wind Waves (Carter, 1982)</a>
          <a :href="hrefFor('cyclone-waves')" @click.exact.prevent="selectCalculator('cyclone-waves')">Cyclone Waves</a>
          <a :href="hrefFor('extreme-waves')" @click.exact.prevent="selectCalculator('extreme-waves')">Extreme Individual Waves (Stive, 1986)</a>
          <a :href="hrefFor('battjes-groenendijk')" @click.exact.prevent="selectCalculator('battjes-groenendijk')">Shallow-Water Wave Heights (Battjes–Groenendijk, 2000)</a>
        </div>
      </div>
      <div class="nav-menu" :class="{ 'nav-menu-open': openMenu === 'sediment' }">
        <button type="button" aria-controls="nav-sediment" :aria-expanded="openMenu === 'sediment'" @click="toggleMenu('sediment')">Sediment Transport <span aria-hidden="true">▾</span></button>
        <div v-show="openMenu === 'sediment'" id="nav-sediment" class="nav-dropdown">
        <a :href="hrefFor('fall-velocity')" @click.exact.prevent="selectCalculator('fall-velocity')">Fall Velocity</a>
        <a :href="hrefFor('bed-shear')" @click.exact.prevent="selectCalculator('bed-shear')">Bed Shear Stress</a>
        <a :href="hrefFor('critical-current')" @click.exact.prevent="selectCalculator('critical-current')">Critical Current Speed</a>
        <a :href="hrefFor('critical-shear')" @click.exact.prevent="selectCalculator('critical-shear')">Critical Bed Shear Stress</a>
        <a :href="hrefFor('critical-orbital')" @click.exact.prevent="selectCalculator('critical-orbital')">Critical Bed Orbital Velocity</a>
        <a :href="hrefFor('beach-slope')" @click.exact.prevent="selectCalculator('beach-slope')">Beach-Face Slope</a>
        <a :href="hrefFor('sediment-density')" @click.exact.prevent="selectCalculator('sediment-density')">Sediment Density and Porosity</a>
      </div></div>
      <div class="nav-menu" :class="{ 'nav-menu-open': openMenu === 'runup' }">
        <button type="button" aria-controls="nav-runup" :aria-expanded="openMenu === 'runup'" @click="toggleMenu('runup')">Run-up &amp; Setup <span aria-hidden="true">▾</span></button>
        <div v-show="openMenu === 'runup'" id="nav-runup" class="nav-dropdown runup-dropdown">
        <a :href="hrefFor('wave-setup')" @click.exact.prevent="selectCalculator('wave-setup')">Wave Run-up &amp; Setup on Beaches (Stockdon et al., 2006)</a>
        <a :href="hrefFor('fringe-setup')" @click.exact.prevent="selectCalculator('fringe-setup')">Wind &amp; Wave Setup on a Fringing Reef</a>
        <a :href="hrefFor('wind-setup')" @click.exact.prevent="selectCalculator('wind-setup')">Wind Setup in an Enclosed Water Body</a>
      </div></div>
      <div class="nav-menu" :class="{ 'nav-menu-open': openMenu === 'engineering' }">
        <button type="button" aria-controls="nav-engineering" :aria-expanded="openMenu === 'engineering'" @click="toggleMenu('engineering')">Engineering <span aria-hidden="true">▾</span></button>
        <div v-show="openMenu === 'engineering'" id="nav-engineering" class="nav-dropdown">
        <a :href="hrefFor('rock-sizing')" @click.exact.prevent="selectCalculator('rock-sizing')">Rock Sizing for Sea Dikes and Revetments</a>
        <div class="nav-folder">
          <button type="button" aria-controls="nav-eurotop" :aria-expanded="openFolder === 'eurotop'" @click="toggleFolder('eurotop')">EurOtop 2018 <span aria-hidden="true">{{ openFolder === 'eurotop' ? '▾' : '▸' }}</span></button>
          <div v-show="openFolder === 'eurotop'" id="nav-eurotop" class="nav-subdropdown">
          <a :href="hrefFor('eurotop-smooth')" @click.exact.prevent="selectCalculator('eurotop-smooth')">Dikes and Embankment Seawalls</a>
          <a :href="hrefFor('eurotop-rubble')" @click.exact.prevent="selectCalculator('eurotop-rubble')">Armoured Rubble Slopes and Mounds</a>
          <a :href="hrefFor('eurotop-vertical')" @click.exact.prevent="selectCalculator('eurotop-vertical')">Vertical and Steep Walls</a>
          <a v-if="preview" :href="hrefFor('eurotop-composite')" @click.exact.prevent="selectCalculator('eurotop-composite')">Composite Vertical Walls</a>
        </div></div>
        <div class="nav-folder">
          <button type="button" aria-controls="nav-transmission" :aria-expanded="openFolder === 'transmission'" @click="toggleFolder('transmission')">Wave Transmission <span aria-hidden="true">{{ openFolder === 'transmission' ? '▾' : '▸' }}</span></button>
          <div v-show="openFolder === 'transmission'" id="nav-transmission" class="nav-subdropdown">
          <a :href="hrefFor('submerged-breakwater')" @click.exact.prevent="selectCalculator('submerged-breakwater')">Submerged Breakwater</a>
          <a :href="hrefFor('reef-balls')" @click.exact.prevent="selectCalculator('reef-balls')">Reef Balls</a>
        </div></div>
      </div></div>
      <div v-if="preview" class="nav-menu" :class="{ 'nav-menu-open': openMenu === 'additional' }">
        <button type="button" aria-controls="nav-additional" :aria-expanded="openMenu === 'additional'" @click="toggleMenu('additional')">Additional Calculators <span aria-hidden="true">▾</span></button>
        <div v-show="openMenu === 'additional'" id="nav-additional" class="nav-dropdown">
        <a :href="hrefFor('theory-selection')" @click.exact.prevent="selectCalculator('theory-selection')">Nonlinear Regular Wave Theory (Fenton FOURIER)</a>
        <a :href="hrefFor('vertical-wall-scour')" @click.exact.prevent="selectCalculator('vertical-wall-scour')">Vertical Wall Toe Scour</a>
        <a :href="hrefFor('toe-armour')" @click.exact.prevent="selectCalculator('toe-armour')">Toe Armour Stability</a>
        <a :href="hrefFor('armour-layers')" @click.exact.prevent="selectCalculator('armour-layers')">Armour, Underlayer and Filters</a>
        <a :href="hrefFor('depth-breaking')" @click.exact.prevent="selectCalculator('depth-breaking')">Depth-Limited Breaking and Beach State</a>
        <a :href="hrefFor('rubble-reflection')" @click.exact.prevent="selectCalculator('rubble-reflection')">Rubble-Mound Reflection Screening</a>
        <a :href="hrefFor('longshore-transport')" @click.exact.prevent="selectCalculator('longshore-transport')">CERC Longshore Sediment Transport</a>
        <a :href="hrefFor('pile-loading')" @click.exact.prevent="selectCalculator('pile-loading')">Slender Pile Loading</a>
        <a :href="hrefFor('pipeline-stability')" @click.exact.prevent="selectCalculator('pipeline-stability')">Pipeline Stability Screening</a>
        <a :href="hrefFor('settling-time')" @click.exact.prevent="selectCalculator('settling-time')">Settling Time</a>
      </div></div>
      <a class="nav-link" :class="{ active: activeCalculator === 'resources' }" :href="hrefFor('resources')" @click.exact.prevent="selectCalculator('resources')">Resources</a>
    </nav>
  </header>

  <main ref="main" tabindex="-1">
    <HomePage v-if="activeCalculator === 'home'" />
    <ResourcesPage v-else-if="activeCalculator === 'resources'" />
    <LinearWaveCalculator v-else-if="activeCalculator === 'linear-wave'" />
    <ExtremeWavesCalculator v-else-if="activeCalculator === 'extreme-waves'" @navigate="selectCalculator" />
    <BattjesGroenendijkCalculator v-else-if="activeCalculator === 'battjes-groenendijk'" />
    <ShoalingRefractionCalculator v-else-if="activeCalculator === 'shoaling-refraction'" />
    <StokesDriftCalculator v-else-if="activeCalculator === 'stokes-drift'" />
    <WindHolthuijsenCalculator v-else-if="activeCalculator === 'wind-holthuijsen'" />
    <WindCarterCalculator v-else-if="activeCalculator === 'wind-carter'" />
    <CycloneWavesCalculator v-else-if="activeCalculator === 'cyclone-waves'" />
    <EurotopCalculator v-else-if="activeCalculator === 'eurotop-smooth'" key="eurotop-smooth" family="smooth" />
    <EurotopCalculator v-else-if="activeCalculator === 'eurotop-rubble'" key="eurotop-rubble" family="rubble" />
    <EurotopCalculator v-else-if="activeCalculator === 'eurotop-vertical'" key="eurotop-vertical" family="vertical" />
    <TheorySelectionCalculator v-else-if="activeCalculator === 'theory-selection'" />
    <RemainingCalculator v-else-if="activeCalculator" :key="activeCalculator" :id="activeCalculator as RemainingId" />
    <section v-else class="content-page"><h1>Page not found</h1><p>Choose a calculator from the navigation menu.</p></section>
  </main>

  <footer id="about">
    <p>Results are engineering aids and should be checked for the intended application.</p>
  </footer>
</template>
