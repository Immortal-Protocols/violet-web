
// The browser field has only the pole feet. Give the original pathfinder
// precisely the same locations as the bullet and player collision surfaces.
impl Terrain {
    pub fn reset_posts(&mut self) { self.sites.clear(); }
    pub fn post(&mut self, at: V) {
        let plane = std::array::from_fn(|i| (V::dir(i as f32 * TAU / PLANES as f32), 11.));
        self.sites.push(Site { at, kind: 6, angle: 0., size: 1., plane })
    }
}
