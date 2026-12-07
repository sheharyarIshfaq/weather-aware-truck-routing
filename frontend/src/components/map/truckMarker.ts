import { Marker, type Map } from 'maplibre-gl'
import './truckMarker.css'

export type TruckState =
  | { kind: 'driving' | 'arrived'; position: [number, number]; westbound: boolean; title: string; detail: string }
  | { kind: 'hidden' }

export function createTruckMarker(map: Map, start: [number, number]) {
  const element = document.createElement('div')
  element.className = 'truck'
  element.innerHTML = `
    <span class="truck__spot">
      <span class="truck__dot">
        <svg class="truck__icon" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M1.5 4.5A1 1 0 0 1 2.5 3.5h6.5a1 1 0 0 1 1 1v1.5h2.1a1 1 0 0 1 .8.4l1.4 1.9a1 1 0 0 1 .2.6v2.1a1 1 0 0 1-1 1h-.6a1.9 1.9 0 0 1-3.6 0H6.4a1.9 1.9 0 0 1-3.6 0h-.3a1 1 0 0 1-1-1z"/>
        </svg>
        <svg class="truck__check" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2"
          stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2.5 6.2 2.3 2.3 4.7-5"/></svg>
      </span>
    </span>
    <span class="truck__label"><span class="truck__title"></span><span class="truck__detail"></span></span>`

  const title = element.querySelector<HTMLElement>('.truck__title')!
  const detail = element.querySelector<HTMLElement>('.truck__detail')!
  const marker = new Marker({ element, anchor: 'left', offset: [-16, 0] }).setLngLat(start).addTo(map)

  function update(state: TruckState) {
    element.style.visibility = state.kind === 'hidden' ? 'hidden' : 'visible'
    if (state.kind === 'hidden') return
    // toggle() with an unchanged value is a no-op, so the arrival pulse plays once.
    element.classList.toggle('truck--arrived', state.kind === 'arrived')
    element.classList.toggle('truck--driving', state.kind === 'driving')
    element.classList.toggle('truck--west', state.westbound)
    marker.setLngLat(state.position)
    if (title.textContent !== state.title) title.textContent = state.title
    if (detail.textContent !== state.detail) detail.textContent = state.detail
  }

  return { update, remove: () => marker.remove() }
}
