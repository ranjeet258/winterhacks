// @ts-check off
export function draw(canvas, r, social, show, demo) {
  const ctx = canvas.getContext('2d')
  const ink = '#122f39',
    rust = '#a63912',
    green = '#006a55',
    paper = '#fffaf0',
    orange = '#ee7740'
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  function text(str, x, y, font, color = ink, maxWidth = 1450, align = 'center') {
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.font = font
    ctx.fillText(str, x, y, maxWidth)
  }
  function path(data, color, width = 0) {
    const p = new Path2D(data)
    if (width) {
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.stroke(p)
    } else {
      ctx.fillStyle = color
      ctx.fill(p)
    }
  }
  function star(x, y, r, c) {
    ctx.save()
    ctx.translate(x, y)
    for (let j = 0; j < 4; j++) {
      ctx.rotate(Math.PI / 2)
      path(
        'M0 0 Q-1 -1 -' +
          r * 0.42 +
          ' -' +
          r * 0.42 +
          ' Q-1 -1 0 -' +
          r +
          ' Q1 -1 ' +
          r * 0.42 +
          ' -' +
          r * 0.42 +
          ' Q1 0 0 0',
        c,
      )
    }
    ctx.restore()
  }
  function logo(x, y, k) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(k, k)
    ctx.lineCap = 'round'
    path('M5 26V12a9 9 0 0 1 9-9h4a8 8 0 0 1 0 16h-4', rust, 5)
    path('M12 11v3c0 7 7 13 15 13', orange, 5)
    text('Raahat', 42, 28, 'bold 34px Arial', ink, 160, 'left')
    ctx.restore()
  }
  function weave(w, h) {
    const palette = ['#006a55', '#eb7a3b', '#edb568', '#a63912', '#143742']
    for (const y of [0, h - 24]) {
      for (let x = 0, i = 0; x < w; x += 24, i++) {
        rect(x, y, 24, 24, palette[i % 5])
        ctx.save()
        ctx.translate(x + 12, y + 12)
        ctx.rotate(Math.PI / 4)
        rect(-5, -5, 10, 10, paper)
        ctx.restore()
      }
    }
  }
  function skyline(w, h) {
    ctx.save()
    ctx.translate(0, h - 24)
    ctx.scale(w / 1080, 1)
    path('M0 0V-186Q140 -198 268 -125T595 -137Q821 -239 1080 -170V0Z', '#f2d9b3')
    path('M0 0V-141Q158 -94 402 -139T771 -110Q910 -73 1080 -166V0Z', '#a2c9b1')
    for (const [x, y, k] of [
      [45, -110, 0.8],
      [99, -103, 0.55],
      [289, -100, 0.65],
      [330, -103, 0.83],
      [740, -97, 0.68],
      [924, -99, 0.54],
      [1004, -112, 0.88],
    ]) {
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(k, k)
      rect(-4, -20, 8, 33, ink)
      path('M0 -107L-26 -60H-15L-35 -23H-21L-43 0H43L21 -23H35L15 -60H26Z', '#215d52')
      ctx.restore()
    }
    function house(x, y, k) {
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(k, k)
      rect(-39, -47, 78, 63, paper)
      rect(20, -78, 12, 32, ink)
      path('M-52 -45L0 -86L52 -45Z', rust)
      rect(-24, -32, 17, 18, '#f8aa48')
      rect(7, -32, 18, 34, ink)
      ctx.restore()
    }
    house(206, -99, 1)
    house(819, -102, 0.9)
    house(872, -89, 0.7)
    path('M0 0V-100C235 -67 342 -111 534 -105S950 -52 1080 -126V0Z', ink)
    const line = 'M0 -62C207 -5 412 -124 700 -66S937 -47 1080 -67'
    path(line, orange, 11)
    ctx.setLineDash([5, 8])
    path(line, paper, 2)
    ctx.setLineDash([])
    ctx.restore()
  }

  const w = social ? 1080 : 1600,
    h = social ? 1080 : 1132
  canvas.width = w
  canvas.height = h
  rect(0, 0, w, h, paper)
  const mid = w / 2,
    title = r.role === 'Volunteer' ? 'Service' : r.role === 'Donor' ? 'Donation' : 'Appreciation'
  const line = r.qty + ' ' + r.item.toLowerCase() + (r.qty === 1 ? '' : 's')
  const verb = r.role === 'Volunteer' ? 'delivered' : r.role === 'Donor' ? 'donated' : 'received'
  const day = new Date(r.at).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  })
  if (!social) {
    rect(29, 47, w - 58, 2, '#cfa979')
    for (const x of [29, w - 31]) rect(x, 47, 2, h - 94, '#cfa979')
    logo(84, 87, 1.62)
    text(
      'WINTER DRIVE' + (demo ? '    /    DEMO' : ''),
      w - 88,
      127,
      'bold 24px Arial',
      ink,
      550,
      'right',
    )
    star(mid, 180, 36, rust)
    for (const x of [mid - 64, mid + 64]) star(x, 180, 12, '#ae783a')
    text('Certificate of ' + title, mid, 312, '94px Georgia', ink, 1420)
    text('P R E S E N T E D   T O', mid, 393, 'bold 23px Arial', rust)
    text(r.name, mid, 513, 'italic 99px Georgia', green, 1270)
    rect(488, 550, 624, 2, '#d2b893')
    text(line + ' ' + verb + ' during the Raahat winter drive.', mid, 628, '36px Georgia', ink, 1400)
    text(
      r.count + ' confirmed handoff' + (r.count === 1 ? '' : 's') + '   /   ' + r.role,
      mid,
      690,
      '29px Arial',
      '#42616a',
      1340,
    )
    text(
      day + '     /     ' + (demo ? 'DEMO · ' : '') + 'RAAHAT ' + r.id.slice(-9).toUpperCase(),
      mid,
      798,
      'bold 23px Arial',
      rust,
      1280,
    )
  } else {
    logo(68, 78, 1.55)
    text(
      'WINTER DRIVE' + (demo ? '    /    DEMO' : ''),
      1010,
      116,
      'bold 22px Arial',
      rust,
      530,
      'right',
    )
    text(r.role.toUpperCase(), mid, 237, 'bold 28px Arial', green)
    text(String(r.qty), mid, 504, 'bold 298px Georgia', rust)
    for (const x of [mid - 236, mid + 236]) star(x, 405, 42, '#df8735')
    text(line.slice(line.indexOf(' ') + 1) + ' ' + verb, mid, 615, '78px Georgia', ink, 964)
    text(show ? r.name : 'Raahat winter drive', mid, 703, 'bold 34px Arial', green, 932)
    text(day, mid, 765, '26px Arial', ink)
  }
  skyline(w, h)
  weave(w, h)
}
