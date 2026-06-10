import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'
import { SUPABASE_URL, SUPABASE_ANON } from './config.js'

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON)

let PAINTINGS = []

function placeholder(color) {
  return `<div style="width:100%;height:100%;background:${color};display:flex;align-items:center;justify-content:center;">
    <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
      <rect x="4" y="8" width="36" height="28" rx="2" stroke="rgba(255,255,255,0.3)" stroke-width="1.2"/>
      <circle cx="14" cy="18" r="4" stroke="rgba(255,255,255,0.3)" stroke-width="1.2"/>
      <path d="M4 28l11-9 8 7 6-5 11 9" stroke="rgba(255,255,255,0.3)" stroke-width="1.2" stroke-linejoin="round"/>
    </svg>
  </div>`
}

function renderGallery() {
  const grid = document.getElementById("galleryGrid")
  grid.innerHTML = PAINTINGS.map(p => `
    <div class="painting-card" data-id="${p.id}" role="button" tabindex="0" aria-label="Ver ${p.name}">
      <div class="card-img">
        ${p.pictureId
          ? `<img src="${p.pictureId}" alt="${p.name}" loading="lazy" style="width:100%;height:100%;object-fit:cover;" />`
          : placeholder('#c4a882')}
      </div>
      <div class="card-overlay">
        <div class="card-info">
          <p class="card-name">${p.name}</p>
          <p class="card-year">${p.year}</p>
        </div>
      </div>
      <span class="card-badge ${p.available}">${p.available}</span>
    </div>`).join("")

  grid.querySelectorAll(".painting-card").forEach(card => {
    card.addEventListener("click",   () => openModal(PAINTINGS.find(p => p.id === card.dataset.id)))
    card.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") card.click() })
  })
}

function openModal(p) {
  document.getElementById("modalTitle").textContent = p.name
  document.getElementById("modalYear").textContent  = p.year
  document.getElementById("modalSize").textContent  = p.size

  const av = document.getElementById("modalAvail")
  av.textContent    = p.available
  av.dataset.status = p.available

  document.getElementById("modalImg").innerHTML = p.pictureId
    ? `<img src="${p.pictureId}" alt="${p.name}" style="width:100%;height:100%;object-fit:cover;" />`
    : placeholder('#c4a882')
  const bd = document.getElementById("modalBackdrop")
  bd.style.display = "flex"
  requestAnimationFrame(() => requestAnimationFrame(() => bd.classList.add("visible")))
  document.body.style.overflow = "hidden"
}

function closeModal() {
  const bd = document.getElementById("modalBackdrop")
  bd.classList.remove("visible")
  setTimeout(() => { bd.style.display = "none"; document.body.style.overflow = "" }, 250)
}

async function loadPaintings() {
  const { data, error } = await supabase
    .from('paints')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error cargando pinturas:', error)
    return
  }

  PAINTINGS = data
  renderGallery() 

  const heroImg = document.getElementById('hero-id-main')
    if (heroImg && PAINTINGS[0]?.pictureId) {
        heroImg.innerHTML = `<img src="${PAINTINGS[0].pictureId}" alt="Top painting" style="width:100%;height:100%;object-fit:cover;" />`
    }
}

// Event listeners
document.getElementById("modalClose").addEventListener("click", closeModal)
document.getElementById("modalCloseBtn").addEventListener("click", closeModal)
document.getElementById("modalContact").addEventListener("click", closeModal)
document.getElementById("modalBackdrop").addEventListener("click", e => { if (e.target === e.currentTarget) closeModal() })
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal() })



const hamburger  = document.getElementById("hamburger")
const mobileMenu = document.getElementById("mobileMenu")
hamburger.addEventListener("click", () => {
  const open = mobileMenu.classList.toggle("open")
  hamburger.setAttribute("aria-expanded", open)
})
mobileMenu.querySelectorAll(".mobile-link").forEach(l => l.addEventListener("click", () => {
  mobileMenu.classList.remove("open")
  hamburger.setAttribute("aria-expanded", false)
}))

loadPaintings()  // <- única llamada, al final