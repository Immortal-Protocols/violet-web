// The phone cannot fetch from the network. Its host supplies the versioned
// game assets via the existing west-file MessageChannel. Share one transfer
// between the actor compiler and the title/lettering decoder.
let pending
export function media() {
  return pending ??= westFile("game").then(buffer => JSON.parse(new TextDecoder().decode(buffer)))
}
export function audio() {
  return westFile("audio")
}
