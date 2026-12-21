// Replay the download gesture only during its resting interval, as on Tell Violet.
{
  const button = document.querySelector('.step .key')
  const drop = button?.querySelector('.drop')
  if (drop && typeof drop.getAnimations === 'function') {
    function replay() {
      const animations = drop.getAnimations({subtree:true})
      if (animations[0]?.effect?.getComputedTiming().progress > .39) {
        for (const animation of animations) animation.currentTime = 0
      }
    }
    button.addEventListener('pointerenter', replay)
    button.addEventListener('focus', replay)
  }
}
