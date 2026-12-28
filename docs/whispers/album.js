(() => {
  const box = document.querySelector('.stack')
  const pages = Array.from(box.querySelectorAll('figure'))
  const buttons = box.querySelector('.controls')
  const [back, next] = buttons.querySelectorAll('button')
  const status = buttons.querySelector('output')
  let current = 0
  function go(number) {
    current = (number + pages.length) % pages.length
    pages.forEach((page, i) => { page.hidden = i !== current })
    const label = pages[current].querySelector('h3').textContent
    status.textContent = String(current+1).padStart(2,'0') + ' / 0' + pages.length
    status.setAttribute('aria-label', label + ', photo ' + (current+1) + ' of ' + pages.length)
  }
  back.addEventListener('click', () => go(current-1))
  next.addEventListener('click', () => go(current+1))
  buttons.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      go(current + (e.key === 'ArrowLeft' ? -1 : 1))
    }
  })
  let x = 0, y = 0
  const touch = box.querySelector('.prints')
  touch.addEventListener('touchstart', e => {
    if(e.touches.length === 1) { x = e.touches[0].clientX; y = e.touches[0].clientY }
    else x = NaN
  }, {passive:true})
  touch.addEventListener('touchend', e => {
    const dx = x - e.changedTouches[0].clientX
    if(Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(y-e.changedTouches[0].clientY)*1.6) go(current+(dx>0 ? 1 : -1))
  }, {passive:true})
  box.classList.add('active')
  go(0)
  buttons.hidden = false
})()