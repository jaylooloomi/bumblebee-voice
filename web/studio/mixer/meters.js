// Linear voltage scale, with the +3 mark at full travel (see displayDesk).
(() => {
  const angle = db => -49 + 99 * 10 ** ((db - 3) / 20)
  const point = (db, r) => {
    const a = angle(db) * Math.PI / 180
    return [120 + 1.36 * r * Math.sin(a), 84 - .76 * r * Math.cos(a)]
  }
  const labels = [-20, -10, -5, 0, 3]
  const marks = [-20,-15,-12,-10,-9,-8,-7,-6,-5,-4,-3,-2,-1,0,1,2,3]
  const scale = marks.map(db => {
    const major = labels.includes(db)
    const [x,y] = point(db, 94)
    const mark = major ? `<text x="${x}" y="${y+4}">${db>0?'+':''}${db}</text>` : ''
    return `<g fill="${db>0?'#aa2116':'#301c0a'}">
      <path d="M${point(db,79)} L${point(db,major?66:72)}"
            stroke="${db>0?'#aa2116':'#301c0a'}" stroke-width="${major?2:1.2}"/>${mark}</g>`
  }).join('')
  document.querySelectorAll('.deck .gauge').forEach((meter, i) => {
    meter.className = 'vu-meter'
    meter.innerHTML = `<div class="vu-plate">DECK ${i?'B':'A'}</div>
      <div class="vu-glass">
        <svg viewBox="0 0 240 105" aria-hidden="true" text-anchor="middle">
          <path d="M${point(-20,80)} A108.8 60.8 0 0 1 ${point(0,80)}" fill="none" stroke="#39220b" stroke-width="2"/>
          <path d="M${point(0,80)} A108.8 60.8 0 0 1 ${point(3,80)}" fill="none" stroke="#ba2b17" stroke-width="5"/>
          ${scale}
          <g transform="translate(120 84) scale(1.36 .76)">
            <path class="vu-needle" d="M-1.1 0 L-.55 -79 H.55 L1.1 0Z" fill="#b7250a"/>
          </g>
          <circle cx="120" cy="84" r="5" fill="#231a12"/>
          <circle cx="120" cy="84" r="2" fill="#9a835f"/>
          <text x="120" y="101" font-size="11" letter-spacing="2" fill="#513314">VU</text>
        </svg>
      </div>`
  })
})()
