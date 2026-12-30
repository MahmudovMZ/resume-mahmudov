import { gsap } from 'gsap'
import { Flip } from 'gsap/Flip'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'

gsap.registerPlugin(Flip, ScrollTrigger, DrawSVGPlugin)
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches
export const small = () => innerWidth <= 700
export const clamp = (v) => Math.max(0, Math.min(1, v))
export const mixN = (a, b, t) => a + (b - a) * t
export const smooth = (t) => t * t * (3 - 2 * t)
// Picks the text for the language of the page.
export const tr = (en, ru) => (document.documentElement.lang === 'ru' ? ru : en)
export { Flip, gsap, ScrollTrigger }
