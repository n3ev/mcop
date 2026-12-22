// draws the night world onto one canvas. WebGL normally; the same quads through
// a 2D canvas where there's no GPU. a "quad" is a piece of a texture atlas
// placed in the recording's own frame px:
//   [sx, sy, w, h, dx, dy]   (w and h are the same in the atlas and the frame)

const VERT = `
attribute vec2 p; attribute vec2 uv; uniform vec4 view; varying vec2 v;
void main(){ v = uv; gl_Position = vec4(p * view.xy + view.zw, 0.0, 1.0); }`
const FRAG = `
precision mediump float; varying vec2 v; uniform sampler2D tex; uniform float alpha;
void main(){ gl_FragColor = texture2D(tex, v) * alpha; }`

// WebGL emulated on the CPU stalls the page copying every frame back, so it has
// to be a real GPU. asked of a spare canvas: once a canvas has had a WebGL
// context it can't have a 2D one.
function hasGpu() {
  const gl = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true })
  if (!gl) return false
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return !/swiftshader|llvmpipe|software|basic render/i.test(name)
}

function glRenderer(canvas, force) {
  if (!force && !hasGpu()) return null
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false })
  if (!gl || gl.isContextLost()) return null
  const prog = gl.createProgram()
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const sh = gl.createShader(type)
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    gl.attachShader(prog, sh)
  }
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)
  const uView = gl.getUniformLocation(prog, 'view')
  const uAlpha = gl.getUniformLocation(prog, 'alpha')
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  for (const [name, off] of [['p', 0], ['uv', 8]]) {
    const loc = gl.getAttribLocation(prog, name)
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 16, off)
  }
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)   // textures are premultiplied
  const verts = new Float32Array(64 * 6 * 4)
  const newTexture = () => {
    const t = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, t)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }
  // a crossfading keyframe is drawn here first, then laid over as one picture
  const groupTex = newTexture()
  const fbo = gl.createFramebuffer()
  let view = [1, 1, 0, 0], groupSized = false, W = 0, H = 0

  const flush = (t, n) => {
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.bufferData(gl.ARRAY_BUFFER, verts.subarray(0, n), gl.DYNAMIC_DRAW)
    gl.drawArrays(gl.TRIANGLES, 0, n / 4)
  }
  const corner = (i, x, y, u, v) => { verts[i] = x; verts[i + 1] = y; verts[i + 2] = u; verts[i + 3] = v }
  const rect = (i, x, y, w, h, u0, v0, u1, v1) => {
    corner(i, x, y, u0, v0); corner(i + 4, x + w, y, u1, v0); corner(i + 8, x, y + h, u0, v1)
    corner(i + 12, x, y + h, u0, v1); corner(i + 16, x + w, y, u1, v0); corner(i + 20, x + w, y + h, u1, v1)
    return i + 24
  }

  return {
    kind: 'webgl',
    upload(bitmap, width, height) {
      const t = newTexture()
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !(typeof ImageBitmap !== 'undefined' && bitmap instanceof ImageBitmap))
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap)
      bitmap.close?.()
      return { t, width, height }
    },
    free(tex) { gl.deleteTexture(tex.t) },
    // scale and offset: frame px -> canvas px
    begin(scale, ox, oy) {
      if (W !== canvas.width || H !== canvas.height) { W = canvas.width; H = canvas.height; groupSized = false }
      gl.viewport(0, 0, W, H)
      view = [(2 * scale) / W, (-2 * scale) / H, (2 * ox) / W - 1, 1 - (2 * oy) / H]
      gl.uniform4fv(uView, view)
      gl.uniform1f(uAlpha, 1)
      gl.enable(gl.BLEND)
    },
    // nothing below canvas row `y` is drawn (the cut face covers it)
    clip(y) {
      if (y >= H) { gl.disable(gl.SCISSOR_TEST); return }
      gl.enable(gl.SCISSOR_TEST)
      gl.scissor(0, H - Math.max(0, Math.ceil(y)), W, Math.max(0, Math.ceil(y)))
    },
    quads(tex, list, opaque) {
      let i = 0
      if (opaque) gl.disable(gl.BLEND)
      for (const [sx, sy, w, h, dx, dy] of list) {
        i = rect(i, dx, dy, w, h, sx / tex.width, sy / tex.height, (sx + w) / tex.width, (sy + h) / tex.height)
        if (i === verts.length) { flush(tex.t, i); i = 0 }
      }
      if (i) flush(tex.t, i)
      if (opaque) gl.enable(gl.BLEND)
    },
    group(alpha, draw) {
      if (!groupSized) {
        gl.bindTexture(gl.TEXTURE_2D, groupTex)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
        groupSized = true
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, groupTex, 0)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      draw()
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.uniform4f(uView, 1, 1, 0, 0)
      gl.uniform1f(uAlpha, alpha)
      flush(groupTex, rect(0, -1, -1, 2, 2, 0, 0, 1, 1))
      gl.uniform4fv(uView, view)
      gl.uniform1f(uAlpha, 1)
    },
  }
}

function canvas2dRenderer(canvas) {
  const main = canvas.getContext('2d', { alpha: false })
  if (!main) return null
  const spare = document.createElement('canvas')
  let c = main, m = [1, 0, 0], clipY = Infinity
  const aim = (ctx) => {
    c = ctx
    c.restore()
    c.save()
    c.setTransform(1, 0, 0, 1, 0, 0)
    if (clipY < canvas.height) { c.beginPath(); c.rect(0, 0, canvas.width, Math.max(0, Math.ceil(clipY))); c.clip() }
    c.setTransform(m[0], 0, 0, m[0], m[1], m[2])
  }
  return {
    kind: '2d',
    upload: (bitmap, width, height) => ({ bitmap, width, height }),
    free: (tex) => tex.bitmap.close?.(),
    begin(scale, ox, oy) { m = [scale, ox, oy]; clipY = Infinity; aim(main) },
    clip(y) { clipY = y; aim(main) },
    quads(tex, list) {
      const kx = tex.bitmap.width / tex.width, ky = tex.bitmap.height / tex.height
      for (const [sx, sy, w, h, dx, dy] of list) c.drawImage(tex.bitmap, sx * kx, sy * ky, w * kx, h * ky, dx, dy, w, h)
    },
    group(alpha, draw) {
      if (spare.width !== canvas.width || spare.height !== canvas.height) { spare.width = canvas.width; spare.height = canvas.height }
      const ctx = spare.getContext('2d')
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, spare.width, spare.height)
      aim(ctx)
      draw()
      aim(main)
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.globalAlpha = alpha
      c.drawImage(spare, 0, 0)
      c.globalAlpha = 1
      aim(main)
    },
  }
}

// force: 'webgl' | '2d' for testing (?backdrop=2d)
export function createRenderer(canvas, force) {
  return (force !== '2d' && glRenderer(canvas, force === 'webgl')) || canvas2dRenderer(canvas)
}
