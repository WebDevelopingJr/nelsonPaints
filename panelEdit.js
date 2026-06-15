import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'
import { SUPABASE_URL, SUPABASE_ANON } from './config.js'

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON)

// ── ELEMENTS ──────────────────────────────────────────────
const loginScreen    = document.getElementById('loginScreen')
const adminScreen    = document.getElementById('adminScreen')
const loginEmail     = document.getElementById('loginEmail')
const loginPassword  = document.getElementById('loginPassword')
const loginError     = document.getElementById('loginError')
const loginBtn       = document.getElementById('loginBtn')
const logoutBtn      = document.getElementById('logoutBtn')
const tableBody      = document.getElementById('tableBody')
const openAddModalBtn = document.getElementById('openAddModal')

const modalBackdrop  = document.getElementById('modalBackdrop')
const modalHeadTitle = document.getElementById('modalHeadTitle')
const modalClose     = document.getElementById('modalClose')
const modalCancel    = document.getElementById('modalCancel')
const modalSave      = document.getElementById('modalSave')
const fieldId        = document.getElementById('fieldId')
const fieldName      = document.getElementById('fieldName')
const fieldYear      = document.getElementById('fieldYear')
const fieldSize      = document.getElementById('fieldSize')
const fieldAvailable = document.getElementById('fieldAvailable')
const errName        = document.getElementById('errName')
const errYear        = document.getElementById('errYear')
const errImg         = document.getElementById('errImg')

// image upload
const imgPreview    = document.getElementById('imgPreview')
const btnUploadFile = document.getElementById('btnUploadFile')
const btnCapture    = document.getElementById('btnCapture')
const btnRemoveImg  = document.getElementById('btnRemoveImg')
const fileInput     = document.getElementById('fileInput')
const captureInput  = document.getElementById('captureInput')

const confirmBackdrop = document.getElementById('confirmBackdrop')
const confirmName     = document.getElementById('confirmName')
const confirmCancel   = document.getElementById('confirmCancel')
const confirmDelete   = document.getElementById('confirmDelete')

// image state
let pendingFile       = null  // File object esperando subir
let currentImgUrl     = null  // URL existente (al editar)
let removeCurrentImg  = false // flag para borrar img existente

// ── AUTH ──────────────────────────────────────────────────
supabase.auth.onAuthStateChange((_event, session) => {
  if (session) {
    loginScreen.style.display = 'none'
    adminScreen.style.display = 'flex'
    loadPaintings()
  } else {
    loginScreen.style.display = 'flex'
    adminScreen.style.display = 'none'
  }
})

loginBtn.addEventListener('click', async () => {
  loginError.textContent = ''
  const email    = loginEmail.value.trim()
  const password = loginPassword.value
  if (!email || !password) { loginError.textContent = 'Please enter email and password.'; return }

  loginBtn.disabled    = true
  loginBtn.textContent = 'Signing in...'
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  loginBtn.disabled    = false
  loginBtn.textContent = 'Sign in'
  if (error) loginError.textContent = 'Incorrect email or password.'
})

loginPassword.addEventListener('keydown', e => { if (e.key === 'Enter') loginBtn.click() })
logoutBtn.addEventListener('click', () => supabase.auth.signOut())

// ── TABLE ─────────────────────────────────────────────────
async function loadPaintings() {
  tableBody.innerHTML = '<tr class="table-loading"><td colspan="6">Loading...</td></tr>'

  const { data, error } = await supabase
    .from('paints')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    tableBody.innerHTML = '<tr class="table-loading"><td colspan="6">Failed to load works.</td></tr>'
    return
  }
  if (!data.length) {
    tableBody.innerHTML = '<tr class="table-loading"><td colspan="6">No works yet. Add one!</td></tr>'
    return
  }

  tableBody.innerHTML = data.map(p => `
    <tr>
      <td>
        ${p.pictureId
          ? `<img src="${p.pictureId}" class="thumb" alt="${p.name}" />`
          : `<div class="thumb-placeholder"></div>`}
      </td>
      <td><strong>${p.name}</strong></td>
      <td>${p.year ?? '—'}</td>
      <td>${p.size ?? '—'}</td>
      <td><span class="badge ${p.available}">${badgeLabel(p.available)}</span></td>
      <td>
        <div class="row-actions">
          <button class="btn-icon" data-action="edit" data-id="${p.id}" title="Editar">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="btn-icon danger" data-action="delete" data-id="${p.id}" title="Eliminar">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>
          </button>
        </div>
      </td>
    </tr>
  `).join('')

  tableBody.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const row = data.find(p => p.id === btn.dataset.id)
      if (btn.dataset.action === 'edit')   openEditModal(row)
      if (btn.dataset.action === 'delete') openConfirm(row)
    })
  })
}

function badgeLabel(val) {
  return { available: 'Available', sold: 'Sold', loan: 'On loan' }[val] ?? val
}

// ── IMAGE UPLOAD UI ────────────────────────────────────────
btnUploadFile.addEventListener('click', () => fileInput.click())
btnCapture.addEventListener('click',    () => captureInput.click())

fileInput.addEventListener('change',    e => handleFileSelected(e.target.files[0]))
captureInput.addEventListener('change', e => handleFileSelected(e.target.files[0]))

function handleFileSelected(file) {
  if (!file) return
  pendingFile      = file
  removeCurrentImg = false
  const url = URL.createObjectURL(file)
  setImgPreview(url)
}

function setImgPreview(url) {
  if (url) {
    imgPreview.innerHTML = `<img src="${url}" alt="preview" style="width:100%;height:100%;object-fit:cover;border-radius:8px;" />`
    btnRemoveImg.style.display = 'inline-flex'
  } else {
    imgPreview.innerHTML = `
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>
      <p>Sin imagen</p>`
    btnRemoveImg.style.display = 'none'
  }
}

btnRemoveImg.addEventListener('click', () => {
  pendingFile      = null
  removeCurrentImg = true
  fileInput.value    = ''
  captureInput.value = ''
  setImgPreview(null)
})

// ── MODAL OPEN / CLOSE ────────────────────────────────────
function resetModal() {
  fieldId.value        = ''
  fieldName.value      = ''
  fieldYear.value      = ''
  fieldSize.value      = ''
  fieldAvailable.value = 'available'
  errName.textContent  = ''
  errYear.textContent  = ''
  errImg.textContent   = ''
  pendingFile          = null
  currentImgUrl        = null
  removeCurrentImg     = false
  fileInput.value      = ''
  captureInput.value   = ''
  setImgPreview(null)
}

openAddModalBtn.addEventListener('click', () => {
  resetModal()
  modalHeadTitle.textContent  = 'Nueva obra'
  modalSave.textContent       = 'Guardar'
  modalBackdrop.style.display = 'flex'
})

function openEditModal(p) {
  resetModal()
  fieldId.value        = p.id
  fieldName.value      = p.name      ?? ''
  fieldYear.value      = p.year      ?? ''
  fieldSize.value      = p.size      ?? ''
  fieldAvailable.value = p.available ?? 'available'
  currentImgUrl        = p.pictureId ?? null
  if (currentImgUrl) setImgPreview(currentImgUrl)
  modalHeadTitle.textContent  = 'Editar obra'
  modalSave.textContent       = 'Guardar cambios'
  modalBackdrop.style.display = 'flex'
}

function closeEditModal() {
  modalBackdrop.style.display = 'none'
}

modalClose.addEventListener('click', closeEditModal)
modalCancel.addEventListener('click', closeEditModal)
modalBackdrop.addEventListener('click', e => { if (e.target === e.currentTarget) closeEditModal() })

// ── SAVE ──────────────────────────────────────────────────
modalSave.addEventListener('click', async () => {
  errName.textContent = ''
  errYear.textContent = ''
  errImg.textContent  = ''

  const name      = fieldName.value.trim()
  const year      = fieldYear.value.trim()
  const size      = fieldSize.value.trim()
  const available = fieldAvailable.value
  const id        = fieldId.value

  let valid = true
  if (!name) { errName.textContent = 'Name is required.'; valid = false }
  if (!year)  { errYear.textContent = 'Year is required.';  valid = false }
  if (!valid) return

  modalSave.disabled    = true
  modalSave.textContent = 'Saving...'

  // -- handle image --
  let pictureId = currentImgUrl  // mantener la existente por defecto

  if (pendingFile) {
    // subir nueva imagen a Storage
    const ext      = pendingFile.name.split('.').pop()
    const filename = `${crypto.randomUUID()}.${ext}`
    const { error: uploadError } = await supabase.storage
      .from('paintings')
      .upload(filename, pendingFile, { upsert: false })

    if (uploadError) {
      errImg.textContent    = 'Failed to upload image. Please try again.'
      modalSave.disabled    = false
      modalSave.textContent = id ? 'Save changes' : 'Save'
      return
    }

    const { data: urlData } = supabase.storage
      .from('paintings')
      .getPublicUrl(filename)

    pictureId = urlData.publicUrl

  } else if (removeCurrentImg) {
    pictureId = null
  }

  // -- save to DB --
  const payload = { name, year, size: size || null, available, pictureId: pictureId || null }

  let error
  if (id) {
    ;({ error } = await supabase.from('paints').update(payload).eq('id', id))
  } else {
    ;({ error } = await supabase.from('paints').insert(payload))
  }

  modalSave.disabled    = false
  modalSave.textContent = id ? 'Save changes' : 'Save'

  if (error) {
    errName.textContent = 'Failed to save. Please try again.'
    return
  }

  closeEditModal()
  loadPaintings()
})

// ── DELETE ────────────────────────────────────────────────
let deleteTarget = null

function openConfirm(p) {
  deleteTarget                  = p
  confirmName.textContent       = p.name
  confirmBackdrop.style.display = 'flex'
}

function closeConfirm() {
  deleteTarget = null
  confirmBackdrop.style.display = 'none'
}

confirmCancel.addEventListener('click', closeConfirm)
confirmBackdrop.addEventListener('click', e => { if (e.target === e.currentTarget) closeConfirm() })

confirmDelete.addEventListener('click', async () => {
  if (!deleteTarget) return

  confirmDelete.disabled    = true
  confirmDelete.textContent = 'Deleting...'

  const { error } = await supabase.from('paints').delete().eq('id', deleteTarget.id)

  confirmDelete.disabled    = false
  confirmDelete.textContent = 'Delete'

  if (error) { alert('Failed to delete. Please try again.'); return }

  closeConfirm()
  loadPaintings()
})

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeEditModal(); closeConfirm() }
})