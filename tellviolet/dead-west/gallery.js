// The host moves its robot hand in normalized screen coordinates. Use the
// active game's hit map for replays and upgrades, including the new cover.
export function connectRobot(frame, state, size) {
  frame.galleryRunState = () => {
    const g = state()
    if (!g) return
    const {player, time, earned:score, dead, wave} = g
    let distance = Infinity, side = 0
    function check(enemy) {
      const d = Math.hypot(enemy.x - player.x, enemy.y - player.y)
      if (d < distance) {
        distance = d
        side = enemy.x < player.x ? 1 : -1
      }
    }
    for (const runner of g.runners) if (!runner.dead && !runner.hidden) check(runner)
    if (g.boss?.life > 0) check(g.boss)
    return {distance, side, time, y:player.y, score, dead, wave}
  }
  frame.galleryRobotTarget = (turn = 0) => {
    const g = state()
    if (!g) return null
    const action = {title:1, won:1, lost:1, pause:9, pick:10 + turn % 3}[g.mode]
    if (!action) return null
    const [w,h] = size()
    let left = w, right = 0, top = h, bottom = 0
    for (let y = 16; y < h; y += 16) for (let x = 16; x < w; x += 16) {
      if (g.point(x,y,w) !== action) continue
      left = Math.min(left,x)
      right = Math.max(right,x)
      top = Math.min(top,y)
      bottom = Math.max(bottom,y)
    }
    return right ? [(left+right)/(2*w),(top+bottom)/(2*h)] : null
  }
}
