// The song from the band's own YouTube video. YouTube's rules: the player stays visible, at least 200x200, with
// nothing on top of it. If it cannot play, `quiet()` turns false and the film uses its own song file.
const API = 'https://www.youtube.com/iframe_api'
const PATIENCE = 7000

export function createTube({ id, start, chorus }) {
  let player
  let ready = false
  let failed = false
  let started = false
  let openedAt = 0
  let part = 0
  let volume = -1
  let on = true
  const show = (yes) => document.body.classList.toggle('tube', yes)
  const fail = () => {
    failed = true
    show(false)
  }
  const play = () => {
    if (!ready || !openedAt || failed) return
    show(true)
    // The player must be on the screen before it starts.
    setTimeout(() => on && player.playVideo(), 900)
  }

  window.onYouTubeIframeAPIReady = () => {
    player = new window.YT.Player('tube', {
      width: 200,
      height: 200,
      videoId: id,
      playerVars: { playsinline: 1, rel: 0, start: Math.floor(start), origin: location.origin },
      events: {
        onReady: () => {
          ready = true
          play()
        },
        onStateChange: ({ data }) => {
          if (data === 1) started = true
          if (data === 0) player.seekTo(start, true)
        },
        onError: fail,
      },
    })
  }
  const script = document.createElement('script')
  script.src = API
  script.onerror = fail
  document.head.append(script)

  return {
    get state() {
      return failed ? 'failed' : started ? 'playing' : ready ? 'ready' : 'loading'
    },
    get time() {
      return started ? player.getCurrentTime() : 0
    },
    get volume() {
      return ready ? player.getVolume() : 0
    },
    open() {
      openedAt = Date.now()
      play()
    },
    quiet: () => started || (!failed && (!openedAt || Date.now() - openedAt < PATIENCE)),
    update(next) {
      if (!started) return
      if (next.volume !== volume) player.setVolume((volume = next.volume))
      if (next.part !== part) player.seekTo((part = next.part) ? chorus : start, true)
    },
    setOn(value) {
      on = value
      if (ready && openedAt && !failed) on ? player.playVideo() : player.pauseVideo()
    },
  }
}
