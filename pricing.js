;(() => {
  const root = document.querySelector('#pricing')
  const box = document.querySelector('#quoteBox')
  const draft = document.querySelector('#quoteText')
  const copy = document.querySelector('#quoteCopy')
  const dock = root.querySelector('.quote-dock')
  const scene = root.querySelector('#sceneExtra')
  const care = root.querySelector('#careExtra')
  const discuss = root.querySelector('#quoteDiscuss')
  const careLabel = root.querySelector('#quoteCare')
  const amount = root.querySelector('#quoteAmount')
  const breakdown = root.querySelector('#quoteBreakdown')
  const mobile = matchMedia('(max-width:710px) and (min-height:450px)')
  const links = ['quoteTG','quoteWA'].map(id => {
    const link = document.getElementById(id)
    return [link,link.href]
  })
  const money = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' ₽'
  function calculation() {
    const plan = root.querySelector('input[name=plan]:checked')
    const price = Number(plan.value)
    const total = price + (scene.checked ? Number(scene.value) : 0)
    amount.textContent = money(total)
    breakdown.textContent = scene.checked ? 'Сайт '+money(price)+' + 3D '+money(scene.value) : 'За разработку'
    careLabel.hidden = !care.checked
    careLabel.textContent = care.checked ? '+ '+money(care.value)+'/мес.' : ''
    return {name:plan.dataset.name,price,total}
  }
  function message() {
    const {name, price, total} = calculation()
    const lines = ['Салават, здравствуйте! Хочу обсудить сайт по тарифу «'+name+'» за '+money(price)+'.']
    if (scene.checked) lines.push('Добавьте 3D за '+money(scene.value)+'. Итого за разработку '+money(total)+'.')
    if (care.checked) lines.push('Также нужна поддержка за '+money(care.value)+' в месяц.')
    lines.push('Когда можно начать?')
    return lines.join(' ').replaceAll(' ',' ')
  }
  function updateLinks() {
    for (const [link, base] of links) {
      link.href = base+'?text='+encodeURIComponent(draft.value)
    }
    copy.textContent = 'Скопировать текст'
  }
  let prevKey,prevText
  discuss.addEventListener('click', () => {
    const key = message()
    draft.value = prevKey === key ? prevText : key
    prevKey = key
    updateLinks()
    box.showModal()
    box.scrollTop = 0
    box.querySelector('.close').focus({preventScroll:true})
  })
  box.addEventListener('close', () => {prevText = draft.value})
  draft.addEventListener('input',updateLinks)
  document.querySelector('#quoteContacts').addEventListener('click',()=>box.close())
  copy.addEventListener('click',async () => {
    try {
      await navigator.clipboard.writeText(draft.value)
      copy.textContent = 'Текст скопирован'
    } catch {
      draft.focus()
      draft.select()
      copy.textContent = document.execCommand('copy') ? 'Текст скопирован' : 'Текст выделен'
    }
  })
  root.addEventListener('change',calculation)
  dock.hidden = false
  calculation()
  // Keep the summary within reach while the options are on screen.
  const plans = root.querySelector('.quote-plans')
  function positionDock() {
    const visible = mobile.matches && plans.getBoundingClientRect().top < innerHeight*.63 &&
      dock.getBoundingClientRect().bottom > innerHeight
    dock.classList.toggle('pinned',visible)
  }
  addEventListener('pageshow',() => {calculation(); positionDock()})
  addEventListener('resize',positionDock)
  addEventListener('scroll',positionDock,{passive:true})
  if ('ResizeObserver' in window) new ResizeObserver(positionDock).observe(document.body)
  positionDock()
})()
