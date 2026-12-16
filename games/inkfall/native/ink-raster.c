/* Inkfall — Fast Anti-Aliased Software Canvas 2D Vector Rasterizer for VioletOS.
 * Pure C11, zero external dependencies (libc + libm only), Cortex-A53 friendly.
 */
#include "ink-raster.h"
#include <math.h>
#include <stdlib.h>
#include <string.h>

#define MAX_SURFACES   512
#define MAX_CLIP_DEPTH 32
#define MAX_SURF_DIM   4096

typedef struct {
    int x0, y0, x1, y1;
    uint8_t *mask; /* NULL unless non-rectangular clip() active */
} ClipState;

typedef struct {
    int w, h;
    uint32_t *pixels;
    int opaque;
    ClipState clip_stack[MAX_CLIP_DEPTH];
    int clip_top;
} Surface;

static Surface g_surfaces[MAX_SURFACES];
static int g_surface_count = 0;

/* Reusable scratch buffers to keep per-draw heap traffic at zero. */
typedef struct { float x, y; } Pt;
typedef struct { int start, count, closed; } Subpath;
typedef struct { float x0, y0, x1, y1; int dir; } Edge;

static Pt      *g_pts = NULL;
static int      g_pts_cap = 0, g_pts_len = 0;
static Subpath *g_subs = NULL;
static int      g_subs_cap = 0, g_subs_len = 0;
static Edge    *g_edges = NULL;
static int      g_edges_cap = 0, g_edges_len = 0;
static float   *g_xs = NULL;
static int     *g_dirs = NULL;
static int      g_xs_cap = 0;
static uint8_t *g_stroke_cov = NULL;
static size_t   g_stroke_cov_cap = 0;
static uint8_t  g_row_cov[MAX_SURF_DIM];
static int      g_st_rmin[MAX_SURF_DIM];
static int      g_st_rmax[MAX_SURF_DIM];

static inline int clampi(int v, int lo, int hi) { return v < lo ? lo : (v > hi ? hi : v); }
static inline float clampf(float v, float lo, float hi) { return v < lo ? lo : (v > hi ? hi : v); }
static inline int mini(int a, int b) { return a < b ? a : b; }
static inline int maxi(int a, int b) { return a > b ? a : b; }

static void ensure_pts(int need) {
    if (need <= g_pts_cap) return;
    int cap = g_pts_cap ? g_pts_cap * 2 : 2048;
    while (cap < need) cap *= 2;
    Pt *n = (Pt *)realloc(g_pts, (size_t)cap * sizeof(Pt));
    if (n) { g_pts = n; g_pts_cap = cap; }
}
static void ensure_subs(int need) {
    if (need <= g_subs_cap) return;
    int cap = g_subs_cap ? g_subs_cap * 2 : 128;
    while (cap < need) cap *= 2;
    Subpath *n = (Subpath *)realloc(g_subs, (size_t)cap * sizeof(Subpath));
    if (n) { g_subs = n; g_subs_cap = cap; }
}
static void ensure_edges(int need) {
    if (need <= g_edges_cap) return;
    int cap = g_edges_cap ? g_edges_cap * 2 : 2048;
    while (cap < need) cap *= 2;
    Edge *n = (Edge *)realloc(g_edges, (size_t)cap * sizeof(Edge));
    if (n) { g_edges = n; g_edges_cap = cap; }
}
static void ensure_xs(int need) {
    if (need <= g_xs_cap) return;
    int cap = g_xs_cap ? g_xs_cap * 2 : 256;
    while (cap < need) cap *= 2;
    float *nx = (float *)realloc(g_xs, (size_t)cap * sizeof(float));
    int   *nd = (int   *)realloc(g_dirs, (size_t)cap * sizeof(int));
    if (nx && nd) { g_xs = nx; g_dirs = nd; g_xs_cap = cap; }
}
static uint8_t *ensure_stroke_cov(size_t need) {
    if (need > g_stroke_cov_cap) {
        size_t cap = g_stroke_cov_cap ? g_stroke_cov_cap * 2 : 65536;
        while (cap < need) cap *= 2;
        uint8_t *n = (uint8_t *)realloc(g_stroke_cov, cap);
        if (!n) return NULL;
        /* Zero newly grown region once; touched spans are always zeroed after compositing. */
        memset(n + g_stroke_cov_cap, 0, cap - g_stroke_cov_cap);
        g_stroke_cov = n;
        g_stroke_cov_cap = cap;
    }
    return g_stroke_cov;
}

static inline void reset_clip_stack(Surface *s) {
    for (int i = 0; i <= s->clip_top; i++) {
        free(s->clip_stack[i].mask);
        s->clip_stack[i].mask = NULL;
    }
    s->clip_top = 0;
    s->clip_stack[0] = (ClipState){ 0, 0, s->w, s->h, NULL };
}

int ink_surface_create(int w, int h) {
    if (g_surface_count >= MAX_SURFACES || w < 1 || h < 1 || w > MAX_SURF_DIM || h > MAX_SURF_DIM) return -1;
    uint32_t *px = (uint32_t *)calloc((size_t)w * (size_t)h, sizeof(uint32_t));
    if (!px) return -1;
    int id = g_surface_count++;
    Surface *s = &g_surfaces[id];
    memset(s, 0, sizeof(*s));
    s->w = w; s->h = h; s->pixels = px; s->opaque = 0;
    s->clip_top = 0;
    s->clip_stack[0] = (ClipState){ 0, 0, w, h, NULL };
    return id;
}

int ink_surface_resize(int id, int w, int h) {
    if (id < 0 || id >= g_surface_count || w < 1 || h < 1 || w > MAX_SURF_DIM || h > MAX_SURF_DIM) return -1;
    Surface *s = &g_surfaces[id];
    if (s->w == w && s->h == h) {
        memset(s->pixels, 0, (size_t)w * (size_t)h * sizeof(uint32_t));
        s->opaque = 0;
        reset_clip_stack(s);
        return id;
    }
    uint32_t *px = (uint32_t *)calloc((size_t)w * (size_t)h, sizeof(uint32_t));
    if (!px) return -1;
    free(s->pixels);
    s->pixels = px; s->w = w; s->h = h; s->opaque = 0;
    reset_clip_stack(s);
    return id;
}

int ink_surface_width(int id)  { return (id >= 0 && id < g_surface_count) ? g_surfaces[id].w : 0; }
int ink_surface_height(int id) { return (id >= 0 && id < g_surface_count) ? g_surfaces[id].h : 0; }
uint32_t *ink_surface_pixels(int id) { return (id >= 0 && id < g_surface_count) ? g_surfaces[id].pixels : NULL; }

void ink_surface_clear(int id) {
    if (id < 0 || id >= g_surface_count) return;
    Surface *s = &g_surfaces[id];
    memset(s->pixels, 0, (size_t)s->w * (size_t)s->h * sizeof(uint32_t));
    s->opaque = 0;
}

/* ---- Pixel Compositing ---- */
static inline uint32_t blend_src_over(uint32_t dst, uint32_t src, int sa) {
    if (sa <= 0) return dst;
    if (sa >= 255) return (src & 0x00ffffffu) | 0xff000000u;
    unsigned da = dst >> 24;
    if (da == 255) {
        unsigned a = (unsigned)sa + 1u;
        unsigned inv = 256u - a;
        unsigned rb = (((dst & 0x00ff00ffu) * inv + (src & 0x00ff00ffu) * a) >> 8) & 0x00ff00ffu;
        unsigned g  = (((dst & 0x0000ff00u) * inv + (src & 0x0000ff00u) * a) >> 8) & 0x0000ff00u;
        return 0xff000000u | rb | g;
    }
    if (da == 0) return (src & 0x00ffffffu) | ((uint32_t)sa << 24);
    unsigned old = (da * (unsigned)(255 - sa) + 127u) / 255u;
    unsigned out = old + (unsigned)sa;
    if (!out) return 0;
    unsigned r = (((src >> 16) & 255u) * (unsigned)sa + ((dst >> 16) & 255u) * old) / out;
    unsigned g = (((src >>  8) & 255u) * (unsigned)sa + ((dst >>  8) & 255u) * old) / out;
    unsigned b = (( src        & 255u) * (unsigned)sa + ( dst        & 255u) * old) / out;
    return (out << 24) | (r << 16) | (g << 8) | b;
}

static inline uint32_t blend_pixel(uint32_t dst, uint32_t src, int sa, int comp) {
    if (sa <= 0) return dst;
    if (comp == INK_COMP_SRC_OVER) return blend_src_over(dst, src, sa);
    if (comp == INK_COMP_DST_OUT) {
        unsigned da = dst >> 24;
        if (!da) return 0;
        unsigned na = (da * (unsigned)(255 - sa) + 127u) / 255u;
        return (na << 24) | (dst & 0x00ffffffu);
    }
    /* INK_COMP_MULTIPLY */
    unsigned da = dst >> 24;
    if (da == 0) return blend_src_over(dst, src, sa);
    unsigned sr = (src >> 16) & 255u, sg = (src >> 8) & 255u, sb = src & 255u;
    unsigned dr = (dst >> 16) & 255u, dg = (dst >> 8) & 255u, db = dst & 255u;
    unsigned mr = (sr * dr + 127u) / 255u;
    unsigned mg = (sg * dg + 127u) / 255u;
    unsigned mb = (sb * db + 127u) / 255u;
    uint32_t mult = 0xff000000u | (mr << 16) | (mg << 8) | mb;
    return blend_src_over(dst, mult, sa);
}

/* ---- Path Flattening ---- */
static inline void push_pt(float x, float y) {
    ensure_pts(g_pts_len + 1);
    if (g_pts_len < g_pts_cap) {
        g_pts[g_pts_len].x = x;
        g_pts[g_pts_len].y = y;
        g_pts_len++;
    }
}

static inline void xform_pt(const float *m, float ix, float iy, float *ox, float *oy) {
    if (!m) { *ox = ix; *oy = iy; return; }
    *ox = m[0] * ix + m[2] * iy + m[4];
    *oy = m[1] * ix + m[3] * iy + m[5];
}

static void flatten_quad(float x0, float y0, float cx, float cy, float x1, float y1, int depth) {
    float mx = 0.5f * (x0 + x1), my = 0.5f * (y0 + y1);
    float dx = cx - mx, dy = cy - my;
    if (depth >= 6 || (dx * dx + dy * dy) <= 0.14f) {
        push_pt(x1, y1);
        return;
    }
    float x01 = 0.5f * (x0 + cx), y01 = 0.5f * (y0 + cy);
    float x12 = 0.5f * (cx + x1), y12 = 0.5f * (cy + y1);
    float xm  = 0.5f * (x01 + x12), ym = 0.5f * (y01 + y12);
    flatten_quad(x0, y0, x01, y01, xm, ym, depth + 1);
    flatten_quad(xm, ym, x12, y12, x1, y1, depth + 1);
}

static void flatten_cubic(float x0, float y0, float c1x, float c1y,
                          float c2x, float c2y, float x1, float y1, int depth) {
    float dx = x1 - x0, dy = y1 - y0;
    float d2 = fabsf((c1x - x1) * dy - (c1y - y1) * dx);
    float d3 = fabsf((c2x - x1) * dy - (c2y - y1) * dx);
    float l2 = dx * dx + dy * dy;
    if (depth >= 6 || ((d2 + d3) * (d2 + d3) <= 0.22f * (l2 + 1.0f))) {
        push_pt(x1, y1);
        return;
    }
    float x01 = 0.5f * (x0 + c1x), y01 = 0.5f * (y0 + c1y);
    float x12 = 0.5f * (c1x + c2x), y12 = 0.5f * (c1y + c2y);
    float x23 = 0.5f * (c2x + x1), y23 = 0.5f * (c2y + y1);
    float x012 = 0.5f * (x01 + x12), y012 = 0.5f * (y01 + y12);
    float x123 = 0.5f * (x12 + x23), y123 = 0.5f * (y12 + y23);
    float xm = 0.5f * (x012 + x123), ym = 0.5f * (y012 + y123);
    flatten_cubic(x0, y0, x01, y01, x012, y012, xm, ym, depth + 1);
    flatten_cubic(xm, ym, x123, y123, x23, y23, x1, y1, depth + 1);
}

static void flatten_cmds(const float *cmds, int count, const float *mat6) {
    g_pts_len = 0;
    g_subs_len = 0;
    int i = 0;
    int cur_sub = -1;
    float cur_x = 0, cur_y = 0;
    while (i < count) {
        int op = (int)cmds[i++];
        if (op == INK_CMD_MOVE && i + 1 < count) {
            float x, y;
            xform_pt(mat6, cmds[i], cmds[i + 1], &x, &y);
            i += 2;
            if (cur_sub >= 0) g_subs[cur_sub].count = g_pts_len - g_subs[cur_sub].start;
            ensure_subs(g_subs_len + 1);
            cur_sub = g_subs_len++;
            g_subs[cur_sub] = (Subpath){ g_pts_len, 0, 0 };
            push_pt(x, y);
            cur_x = x; cur_y = y;
        } else if (op == INK_CMD_LINE && i + 1 < count) {
            float x, y;
            xform_pt(mat6, cmds[i], cmds[i + 1], &x, &y);
            i += 2;
            if (cur_sub < 0) {
                ensure_subs(g_subs_len + 1);
                cur_sub = g_subs_len++;
                g_subs[cur_sub] = (Subpath){ g_pts_len, 0, 0 };
            }
            push_pt(x, y);
            cur_x = x; cur_y = y;
        } else if (op == INK_CMD_QUAD && i + 3 < count) {
            float cx, cy, x, y;
            xform_pt(mat6, cmds[i], cmds[i + 1], &cx, &cy);
            xform_pt(mat6, cmds[i + 2], cmds[i + 3], &x, &y);
            i += 4;
            if (cur_sub < 0) {
                ensure_subs(g_subs_len + 1);
                cur_sub = g_subs_len++;
                g_subs[cur_sub] = (Subpath){ g_pts_len, 0, 0 };
                push_pt(cx, cy);
                cur_x = cx; cur_y = cy;
            }
            flatten_quad(cur_x, cur_y, cx, cy, x, y, 0);
            cur_x = x; cur_y = y;
        } else if (op == INK_CMD_CUBIC && i + 5 < count) {
            float c1x, c1y, c2x, c2y, x, y;
            xform_pt(mat6, cmds[i], cmds[i + 1], &c1x, &c1y);
            xform_pt(mat6, cmds[i + 2], cmds[i + 3], &c2x, &c2y);
            xform_pt(mat6, cmds[i + 4], cmds[i + 5], &x, &y);
            i += 6;
            if (cur_sub < 0) {
                ensure_subs(g_subs_len + 1);
                cur_sub = g_subs_len++;
                g_subs[cur_sub] = (Subpath){ g_pts_len, 0, 0 };
                push_pt(c1x, c1y);
                cur_x = c1x; cur_y = c1y;
            }
            flatten_cubic(cur_x, cur_y, c1x, c1y, c2x, c2y, x, y, 0);
            cur_x = x; cur_y = y;
        } else if (op == INK_CMD_CLOSE) {
            if (cur_sub >= 0) {
                g_subs[cur_sub].closed = 1;
                if (g_pts_len > g_subs[cur_sub].start) {
                    cur_x = g_pts[g_subs[cur_sub].start].x;
                    cur_y = g_pts[g_subs[cur_sub].start].y;
                }
            }
        } else {
            break;
        }
    }
    if (cur_sub >= 0) g_subs[cur_sub].count = g_pts_len - g_subs[cur_sub].start;
}

/* ---- Clip Stack ---- */
void ink_clip_push(int id) {
    if (id < 0 || id >= g_surface_count) return;
    Surface *s = &g_surfaces[id];
    if (s->clip_top + 1 >= MAX_CLIP_DEPTH) return;
    ClipState prev = s->clip_stack[s->clip_top];
    s->clip_top++;
    s->clip_stack[s->clip_top] = prev;
    if (prev.mask) {
        size_t sz = (size_t)s->w * (size_t)s->h;
        uint8_t *copy = (uint8_t *)malloc(sz);
        if (copy) memcpy(copy, prev.mask, sz);
        s->clip_stack[s->clip_top].mask = copy;
    }
}

void ink_clip_pop(int id) {
    if (id < 0 || id >= g_surface_count) return;
    Surface *s = &g_surfaces[id];
    if (s->clip_top <= 0) return;
    free(s->clip_stack[s->clip_top].mask);
    s->clip_stack[s->clip_top].mask = NULL;
    s->clip_top--;
}

void ink_clip_rect(int id, float x, float y, float w, float h) {
    if (id < 0 || id >= g_surface_count) return;
    Surface *s = &g_surfaces[id];
    ClipState *c = &s->clip_stack[s->clip_top];
    int rx0 = clampi((int)floorf(x), 0, s->w);
    int ry0 = clampi((int)floorf(y), 0, s->h);
    int rx1 = clampi((int)ceilf(x + w), 0, s->w);
    int ry1 = clampi((int)ceilf(y + h), 0, s->h);
    if (rx0 > c->x0) c->x0 = rx0;
    if (ry0 > c->y0) c->y0 = ry0;
    if (rx1 < c->x1) c->x1 = rx1;
    if (ry1 < c->y1) c->y1 = ry1;
    if (c->x0 >= c->x1 || c->y0 >= c->y1) { c->x0 = c->x1 = c->y0 = c->y1 = 0; }
}

/* ---- Scanline Polygon Core (renders into surface OR byte clip mask) ---- */
static void rasterize_edges(Surface *s, const ClipState *clip,
                            uint32_t argb, const Surface *pat,
                            int fill_rule, int base_alpha, int comp,
                            uint8_t *dst_mask) {
    if (g_edges_len == 0 || clip->x0 >= clip->x1 || clip->y0 >= clip->y1) return;

    float min_y = 1e9f, max_y = -1e9f;
    for (int i = 0; i < g_edges_len; i++) {
        if (g_edges[i].y0 < min_y) min_y = g_edges[i].y0;
        if (g_edges[i].y1 > max_y) max_y = g_edges[i].y1;
    }
    int y_start = maxi(clip->y0, (int)floorf(min_y));
    int y_end   = mini(clip->y1 - 1, (int)ceilf(max_y));
    if (y_start > y_end) return;

    ensure_xs(g_edges_len + 4);
    int cx0 = clip->x0, cx1 = clip->x1;
    const uint8_t *cmask = clip->mask;
    int sw = s->w;

    /* 2x vertical supersampling + exact fractional horizontal coverage (fast & smooth AA) */
    static const float sub_y[2] = { 0.25f, 0.75f };

    for (int y = y_start; y <= y_end; y++) {
        int touch_min = cx1, touch_max = cx0 - 1;
        for (int sub = 0; sub < 2; sub++) {
            float sy = (float)y + sub_y[sub];
            int n = 0;
            for (int i = 0; i < g_edges_len; i++) {
                const Edge *e = &g_edges[i];
                if (sy < e->y0 || sy >= e->y1) continue;
                float t = (sy - e->y0) / (e->y1 - e->y0);
                float ix = e->x0 + t * (e->x1 - e->x0);
                /* Insertion sort by x */
                int j = n++;
                while (j > 0 && g_xs[j - 1] > ix) {
                    g_xs[j] = g_xs[j - 1];
                    g_dirs[j] = g_dirs[j - 1];
                    j--;
                }
                g_xs[j] = ix;
                g_dirs[j] = e->dir;
            }
            if (n < 2) continue;

            int wind = 0;
            int inside = 0;
            float span_l = 0.0f;
            for (int i = 0; i < n; i++) {
                int prev_in = inside;
                if (fill_rule == INK_FILL_EVENODD) {
                    inside ^= 1;
                } else {
                    wind += g_dirs[i];
                    inside = (wind != 0);
                }
                if (!prev_in && inside) {
                    span_l = g_xs[i];
                } else if (prev_in && !inside) {
                    float span_r = g_xs[i];
                    if (span_r <= (float)cx0 || span_l >= (float)cx1) continue;
                    if (span_l < (float)cx0) span_l = (float)cx0;
                    if (span_r > (float)cx1) span_r = (float)cx1;
                    int xl = (int)floorf(span_l);
                    int xr = (int)floorf(span_r);
                    if (xl < cx0) xl = cx0;
                    if (xr >= cx1) xr = cx1 - 1;
                    if (xl > xr) continue;
                    if (xl < touch_min) touch_min = xl;
                    if (xr > touch_max) touch_max = xr;
                    if (xl == xr) {
                        int add = (int)((span_r - span_l) * 127.5f + 0.5f);
                        int v = (int)g_row_cov[xl] + add;
                        g_row_cov[xl] = (uint8_t)(v > 255 ? 255 : v);
                    } else {
                        int add_l = (int)(((float)(xl + 1) - span_l) * 127.5f + 0.5f);
                        int vl = (int)g_row_cov[xl] + add_l;
                        g_row_cov[xl] = (uint8_t)(vl > 255 ? 255 : vl);
                        for (int px = xl + 1; px < xr; px++) {
                            int v = (int)g_row_cov[px] + 128;
                            g_row_cov[px] = (uint8_t)(v > 255 ? 255 : v);
                        }
                        int add_r = (int)((span_r - (float)xr) * 127.5f + 0.5f);
                        if (add_r > 0) {
                            int vr = (int)g_row_cov[xr] + add_r;
                            g_row_cov[xr] = (uint8_t)(vr > 255 ? 255 : vr);
                        }
                    }
                }
            }
        }
        if (touch_min > touch_max) continue;

        if (dst_mask) {
            uint8_t *mrow = dst_mask + (size_t)y * (size_t)sw;
            for (int px = touch_min; px <= touch_max; px++) {
                uint8_t cov = g_row_cov[px];
                g_row_cov[px] = 0;
                if (cov) mrow[px] = cov;
            }
        } else {
            uint32_t *row = s->pixels + (size_t)y * (size_t)sw;
            const uint8_t *cm = cmask ? (cmask + (size_t)y * (size_t)sw) : NULL;
            if (pat) {
                int pw = pat->w, ph = pat->h;
                int py = y % ph;
                if (py < 0) py += ph;
                const uint32_t *prow = pat->pixels + (size_t)py * (size_t)pw;
                for (int px = touch_min; px <= touch_max; px++) {
                    int cov = g_row_cov[px];
                    g_row_cov[px] = 0;
                    if (!cov) continue;
                    if (cm) { cov = (cov * cm[px] + 127) / 255; if (!cov) continue; }
                    uint32_t tc = prow[px % pw];
                    int ta = (int)(tc >> 24);
                    if (!ta) continue;
                    int sa = (ta * base_alpha * cov) / (255 * 255);
                    if (sa > 0) row[px] = blend_pixel(row[px], tc, sa, comp);
                }
            } else if (base_alpha == 255 && comp == INK_COMP_SRC_OVER && !cm) {
                uint32_t opaque_c = (argb & 0x00ffffffu) | 0xff000000u;
                for (int px = touch_min; px <= touch_max; px++) {
                    int cov = g_row_cov[px];
                    g_row_cov[px] = 0;
                    if (!cov) continue;
                    if (cov >= 254) row[px] = opaque_c;
                    else row[px] = blend_src_over(row[px], argb, cov);
                }
            } else {
                for (int px = touch_min; px <= touch_max; px++) {
                    int cov = g_row_cov[px];
                    g_row_cov[px] = 0;
                    if (!cov) continue;
                    if (cm) { cov = (cov * cm[px] + 127) / 255; if (!cov) continue; }
                    int sa = (base_alpha * cov + 127) / 255;
                    if (sa > 0) row[px] = blend_pixel(row[px], argb, sa, comp);
                }
            }
        }
    }
}

static void build_edges_from_subpaths(void) {
    g_edges_len = 0;
    for (int s = 0; s < g_subs_len; s++) {
        int start = g_subs[s].start;
        int cnt   = g_subs[s].count;
        if (cnt < 3) continue;
        ensure_edges(g_edges_len + cnt + 1);
        for (int i = 0; i < cnt; i++) {
            Pt p0 = g_pts[start + i];
            Pt p1 = g_pts[start + ((i + 1) % cnt)];
            if (fabsf(p0.y - p1.y) < 1e-4f) continue;
            if (p0.y < p1.y) {
                g_edges[g_edges_len++] = (Edge){ p0.x, p0.y, p1.x, p1.y, 1 };
            } else {
                g_edges[g_edges_len++] = (Edge){ p1.x, p1.y, p0.x, p0.y, -1 };
            }
        }
    }
}

void ink_clip_path(int id, const float *cmds, int count, const float *mat6, int fill_rule) {
    if (id < 0 || id >= g_surface_count || !cmds || count <= 0) return;
    Surface *s = &g_surfaces[id];
    ClipState *c = &s->clip_stack[s->clip_top];
    flatten_cmds(cmds, count, mat6);

    /* Fast-path: single axis-aligned rectangle clip! */
    if (g_subs_len == 1 && (g_subs[0].count == 4 || g_subs[0].count == 5)) {
        int st = g_subs[0].start;
        int n = g_subs[0].count;
        if (n == 5 && fabsf(g_pts[st].x - g_pts[st + 4].x) < 1e-3f && fabsf(g_pts[st].y - g_pts[st + 4].y) < 1e-3f) n = 4;
        if (n == 4) {
            Pt p0 = g_pts[st], p1 = g_pts[st + 1], p2 = g_pts[st + 2], p3 = g_pts[st + 3];
            int aligned = ((fabsf(p0.y - p1.y) < 1e-3f && fabsf(p1.x - p2.x) < 1e-3f &&
                            fabsf(p2.y - p3.y) < 1e-3f && fabsf(p3.x - p0.x) < 1e-3f) ||
                           (fabsf(p0.x - p1.x) < 1e-3f && fabsf(p1.y - p2.y) < 1e-3f &&
                            fabsf(p2.x - p3.x) < 1e-3f && fabsf(p3.y - p0.y) < 1e-3f));
            if (aligned) {
                float minx = fminf(fminf(p0.x, p1.x), fminf(p2.x, p3.x));
                float maxx = fmaxf(fmaxf(p0.x, p1.x), fmaxf(p2.x, p3.x));
                float miny = fminf(fminf(p0.y, p1.y), fminf(p2.y, p3.y));
                float maxy = fmaxf(fmaxf(p0.y, p1.y), fmaxf(p2.y, p3.y));
                ink_clip_rect(id, minx, miny, maxx - minx, maxy - miny);
                return;
            }
        }
    }

    build_edges_from_subpaths();
    size_t sz = (size_t)s->w * (size_t)s->h;
    uint8_t *new_mask = (uint8_t *)calloc(sz, 1);
    if (!new_mask) return;
    ClipState full_box = { c->x0, c->y0, c->x1, c->y1, NULL };
    rasterize_edges(s, &full_box, 0xffffffffu, NULL, fill_rule, 255, INK_COMP_SRC_OVER, new_mask);
    if (c->mask) {
        for (size_t i = 0; i < sz; i++) {
            new_mask[i] = (uint8_t)(((unsigned)new_mask[i] * (unsigned)c->mask[i] + 127u) / 255u);
        }
        free(c->mask);
    }
    c->mask = new_mask;
}

void ink_fill_rect(int id, float x, float y, float w, float h,
                   uint32_t argb, int pat_id, int alpha, int comp) {
    if (id < 0 || id >= g_surface_count || w == 0.0f || h == 0.0f) return;
    if (w < 0.0f) { x += w; w = -w; }
    if (h < 0.0f) { y += h; h = -h; }
    Surface *s = &g_surfaces[id];
    const ClipState *c = &s->clip_stack[s->clip_top];
    const Surface *pat = (pat_id >= 0 && pat_id < g_surface_count) ? &g_surfaces[pat_id] : NULL;
    int x0 = maxi(c->x0, (int)floorf(x + 0.01f));
    int y0 = maxi(c->y0, (int)floorf(y + 0.01f));
    int x1 = mini(c->x1, (int)ceilf(x + w - 0.01f));
    int y1 = mini(c->y1, (int)ceilf(y + h - 0.01f));
    if (x0 >= x1 || y0 >= y1) return;

    int ca = pat ? clampi(alpha, 0, 255) : ((int)(argb >> 24) * clampi(alpha, 0, 255) + 127) / 255;
    if (ca <= 0) return;

    if (!pat && ca == 255 && comp == INK_COMP_SRC_OVER && !c->mask) {
        uint32_t fill = (argb & 0x00ffffffu) | 0xff000000u;
        if (x0 == 0 && y0 == 0 && x1 == s->w && y1 == s->h) s->opaque = 1;
        for (int py = y0; py < y1; py++) {
            uint32_t *row = s->pixels + (size_t)py * (size_t)s->w;
            for (int px = x0; px < x1; px++) row[px] = fill;
        }
        return;
    }

    for (int py = y0; py < y1; py++) {
        uint32_t *row = s->pixels + (size_t)py * (size_t)s->w;
        const uint8_t *cm = c->mask ? (c->mask + (size_t)py * (size_t)s->w) : NULL;
        if (pat) {
            int pw = pat->w, ph = pat->h;
            int ty = py % ph; if (ty < 0) ty += ph;
            const uint32_t *prow = pat->pixels + (size_t)ty * (size_t)pw;
            for (int px = x0; px < x1; px++) {
                uint32_t tc = prow[px % pw];
                int sa = ((int)(tc >> 24) * ca + 127) / 255;
                if (cm) sa = (sa * cm[px] + 127) / 255;
                if (sa > 0) row[px] = blend_pixel(row[px], tc, sa, comp);
            }
        } else {
            for (int px = x0; px < x1; px++) {
                int sa = cm ? (ca * cm[px] + 127) / 255 : ca;
                if (sa > 0) row[px] = blend_pixel(row[px], argb, sa, comp);
            }
        }
    }
}

void ink_clear_rect(int id, float x, float y, float w, float h) {
    if (id < 0 || id >= g_surface_count || w == 0.0f || h == 0.0f) return;
    if (w < 0.0f) { x += w; w = -w; }
    if (h < 0.0f) { y += h; h = -h; }
    Surface *s = &g_surfaces[id];
    const ClipState *c = &s->clip_stack[s->clip_top];
    int x0 = maxi(c->x0, (int)floorf(x));
    int y0 = maxi(c->y0, (int)floorf(y));
    int x1 = mini(c->x1, (int)ceilf(x + w));
    int y1 = mini(c->y1, (int)ceilf(y + h));
    if (x0 >= x1 || y0 >= y1) return;
    s->opaque = 0;
    for (int py = y0; py < y1; py++) {
        memset(s->pixels + (size_t)py * (size_t)s->w + x0, 0, (size_t)(x1 - x0) * sizeof(uint32_t));
    }
}

void ink_path_fill(int id, const float *cmds, int count, const float *mat6,
                   uint32_t argb, int pat_id, int fill_rule, int alpha, int comp) {
    if (id < 0 || id >= g_surface_count || !cmds || count <= 0) return;
    Surface *s = &g_surfaces[id];
    const ClipState *c = &s->clip_stack[s->clip_top];
    const Surface *pat = (pat_id >= 0 && pat_id < g_surface_count) ? &g_surfaces[pat_id] : NULL;
    int base_alpha = pat ? clampi(alpha, 0, 255) : ((int)(argb >> 24) * clampi(alpha, 0, 255) + 127) / 255;
    if (base_alpha <= 0) return;
    flatten_cmds(cmds, count, mat6);
    build_edges_from_subpaths();
    rasterize_edges(s, c, argb, pat, fill_rule, base_alpha, comp, NULL);
}

/* ---- Anti-Aliased Capsule Stroke Rasterizer ---- */
static inline void raster_segment_cov(uint8_t *cov, int bx0, int by0, int bw, int bh,
                                      float x0, float y0, float x1, float y1,
                                      float hr, float peak_scale, int cap_start, int cap_end) {
    float dx = x1 - x0, dy = y1 - y0;
    float len2 = dx * dx + dy * dy;
    float pad = hr + 1.25f;
    float minx = fminf(x0, x1) - pad, maxx = fmaxf(x0, x1) + pad;
    float miny = fminf(y0, y1) - pad, maxy = fmaxf(y0, y1) + pad;
    int sx0 = maxi(0, (int)floorf(minx) - bx0);
    int sy0 = maxi(0, (int)floorf(miny) - by0);
    int sx1 = mini(bw - 1, (int)ceilf(maxx) - bx0);
    int sy1 = mini(bh - 1, (int)ceilf(maxy) - by0);
    if (sx0 > sx1 || sy0 > sy1) return;

    float outer = hr + 0.55f;
    float inner = hr - 0.55f;
    float outer2 = outer * outer;
    float inner2 = inner > 0.0f ? inner * inner : -1.0f;
    float inv_aa = (255.0f * peak_scale) / 1.10f;
    int peak_i = (int)(255.0f * peak_scale + 0.5f);
    if (peak_i > 255) peak_i = 255;

    if (len2 < 1e-6f) {
        /* Degenerate dot */
        for (int ry = sy0; ry <= sy1; ry++) {
            float py = (float)(by0 + ry) + 0.5f - y0;
            uint8_t *row = cov + (size_t)ry * (size_t)bw;
            int touched = 0;
            for (int rx = sx0; rx <= sx1; rx++) {
                float px = (float)(bx0 + rx) + 0.5f - x0;
                float d2 = px * px + py * py;
                if (d2 >= outer2) continue;
                int c = (d2 <= inner2) ? peak_i : (int)((outer - sqrtf(d2)) * inv_aa);
                if (c > row[rx]) { row[rx] = (uint8_t)(c > 255 ? 255 : c); touched = 1; }
            }
            if (touched) {
                if (sx0 < g_st_rmin[ry]) g_st_rmin[ry] = sx0;
                if (sx1 > g_st_rmax[ry]) g_st_rmax[ry] = sx1;
            }
        }
        return;
    }

    float inv_len2 = 1.0f / len2;
    float inv_len  = 0.0f;
    float ux = 0.0f, uy = 0.0f, seg_len = 0.0f;
    int butt_any = (cap_start == INK_CAP_BUTT || cap_end == INK_CAP_BUTT);
    if (butt_any || cap_start == INK_CAP_SQUARE || cap_end == INK_CAP_SQUARE) {
        seg_len = sqrtf(len2);
        inv_len = 1.0f / seg_len;
        ux = dx * inv_len;
        uy = dy * inv_len;
        if (cap_start == INK_CAP_SQUARE) { x0 -= ux * hr; y0 -= uy * hr; dx = x1 - x0; dy = y1 - y0; seg_len += hr; len2 = seg_len * seg_len; inv_len2 = 1.0f / len2; }
        if (cap_end   == INK_CAP_SQUARE) { x1 += ux * hr; y1 += uy * hr; dx = x1 - x0; dy = y1 - y0; seg_len += hr; len2 = seg_len * seg_len; inv_len2 = 1.0f / len2; }
    }

    /* Tight per-row horizontal scan clamping for diagonal segments */
    int use_slope_clamp = (fabsf(dy) > 1.5f && fabsf(dx) > 1.5f && (sx1 - sx0) > 14);
    float inv_dy = use_slope_clamp ? (1.0f / dy) : 0.0f;
    float x_half = use_slope_clamp ? (outer * sqrtf(len2) / fabsf(dy) + 1.5f) : 0.0f;

    for (int ry = sy0; ry <= sy1; ry++) {
        float py = (float)(by0 + ry) + 0.5f;
        float wy = py - y0;
        int row_x0 = sx0, row_x1 = sx1;
        if (use_slope_clamp) {
            float xmid = x0 + wy * dx * inv_dy;
            int lo = (int)floorf(xmid - x_half) - bx0;
            int hi = (int)ceilf(xmid + x_half) - bx0;
            if (lo > row_x0) row_x0 = lo;
            if (hi < row_x1) row_x1 = hi;
            if (row_x0 > row_x1) continue;
        }
        uint8_t *row = cov + (size_t)ry * (size_t)bw;
        int r0 = bw, r1 = -1;
        for (int rx = row_x0; rx <= row_x1; rx++) {
            float px = (float)(bx0 + rx) + 0.5f;
            float wx = px - x0;
            float dot = wx * dx + wy * dy;
            float t = dot * inv_len2;
            if (t < 0.0f) {
                if (cap_start == INK_CAP_BUTT) {
                    float along = -(wx * ux + wy * uy);
                    if (along > 0.55f) continue;
                    float perp = fabsf(wx * uy - wy * ux);
                    if (perp >= outer) continue;
                    float cp = clampf((outer - perp) / 1.10f, 0.0f, 1.0f);
                    float ca = clampf((0.55f - along) / 1.10f, 0.0f, 1.0f);
                    int c = (int)(cp * ca * (float)peak_i + 0.5f);
                    if (c > row[rx]) { row[rx] = (uint8_t)c; if (rx < r0) r0 = rx; if (rx > r1) r1 = rx; }
                    continue;
                }
                t = 0.0f;
            } else if (t > 1.0f) {
                if (cap_end == INK_CAP_BUTT) {
                    float along = (wx * ux + wy * uy) - seg_len;
                    if (along > 0.55f) continue;
                    float perp = fabsf(wx * uy - wy * ux);
                    if (perp >= outer) continue;
                    float cp = clampf((outer - perp) / 1.10f, 0.0f, 1.0f);
                    float ca = clampf((0.55f - along) / 1.10f, 0.0f, 1.0f);
                    int c = (int)(cp * ca * (float)peak_i + 0.5f);
                    if (c > row[rx]) { row[rx] = (uint8_t)c; if (rx < r0) r0 = rx; if (rx > r1) r1 = rx; }
                    continue;
                }
                t = 1.0f;
            }
            float cx = wx - t * dx;
            float cy = wy - t * dy;
            float d2 = cx * cx + cy * cy;
            if (d2 >= outer2) continue;
            int c;
            if (d2 <= inner2) {
                c = peak_i;
            } else {
                c = (int)((outer - sqrtf(d2)) * inv_aa);
                if (c < 0) c = 0;
                if (c > peak_i) c = peak_i;
            }
            if (c > row[rx]) { row[rx] = (uint8_t)c; if (rx < r0) r0 = rx; if (rx > r1) r1 = rx; }
        }
        if (r1 >= r0) {
            if (r0 < g_st_rmin[ry]) g_st_rmin[ry] = r0;
            if (r1 > g_st_rmax[ry]) g_st_rmax[ry] = r1;
        }
    }
}

void ink_path_stroke(int id, const float *cmds, int count, const float *mat6,
                     uint32_t argb, float line_width, int cap, int join,
                     float dash_on, float dash_off, int alpha, int comp) {
    (void)join;
    if (id < 0 || id >= g_surface_count || !cmds || count <= 0 || line_width <= 0.0f) return;
    Surface *s = &g_surfaces[id];
    const ClipState *clip = &s->clip_stack[s->clip_top];
    if (clip->x0 >= clip->x1 || clip->y0 >= clip->y1) return;

    int base_alpha = ((int)(argb >> 24) * clampi(alpha, 0, 255) + 127) / 255;
    if (base_alpha <= 0) return;

    flatten_cmds(cmds, count, mat6);
    if (g_pts_len == 0) return;

    float peak_scale = 1.0f;
    float hr = line_width * 0.5f;
    if (hr < 0.55f) {
        peak_scale = clampf(line_width / 1.10f, 0.12f, 1.0f);
        hr = 0.55f;
    }

    float minx = 1e9f, miny = 1e9f, maxx = -1e9f, maxy = -1e9f;
    for (int i = 0; i < g_pts_len; i++) {
        if (g_pts[i].x < minx) minx = g_pts[i].x;
        if (g_pts[i].y < miny) miny = g_pts[i].y;
        if (g_pts[i].x > maxx) maxx = g_pts[i].x;
        if (g_pts[i].y > maxy) maxy = g_pts[i].y;
    }
    float pad = hr + 2.0f;
    int bx0 = maxi(clip->x0, (int)floorf(minx - pad));
    int by0 = maxi(clip->y0, (int)floorf(miny - pad));
    int bx1 = mini(clip->x1, (int)ceilf(maxx + pad));
    int by1 = mini(clip->y1, (int)ceilf(maxy + pad));
    if (bx0 >= bx1 || by0 >= by1) return;

    int bw = bx1 - bx0, bh = by1 - by0;
    size_t bsz = (size_t)bw * (size_t)bh;
    uint8_t *cov = ensure_stroke_cov(bsz);
    if (!cov) return;
    for (int ry = 0; ry < bh; ry++) { g_st_rmin[ry] = bw; g_st_rmax[ry] = -1; }

    int use_dash = (dash_on > 0.05f && dash_off > 0.05f);
    float period = dash_on + dash_off;

    for (int si = 0; si < g_subs_len; si++) {
        int st = g_subs[si].start;
        int n  = g_subs[si].count;
        int closed = g_subs[si].closed;
        if (n <= 0) continue;
        if (n == 1) {
            if (cap == INK_CAP_ROUND || cap == INK_CAP_SQUARE) {
                raster_segment_cov(cov, bx0, by0, bw, bh,
                                   g_pts[st].x, g_pts[st].y, g_pts[st].x, g_pts[st].y,
                                   hr, peak_scale, cap, cap);
            }
            continue;
        }
        int segs = closed ? n : (n - 1);
        float dash_pos = 0.0f;
        for (int k = 0; k < segs; k++) {
            Pt p0 = g_pts[st + k];
            Pt p1 = g_pts[st + ((k + 1) % n)];
            int cs = (!closed && k == 0) ? cap : INK_CAP_ROUND;
            int ce = (!closed && k == segs - 1) ? cap : INK_CAP_ROUND;
            if (!use_dash) {
                raster_segment_cov(cov, bx0, by0, bw, bh, p0.x, p0.y, p1.x, p1.y, hr, peak_scale, cs, ce);
            } else {
                float dx = p1.x - p0.x, dy = p1.y - p0.y;
                float slen = sqrtf(dx * dx + dy * dy);
                if (slen < 1e-4f) continue;
                float walked = 0.0f;
                while (walked < slen) {
                    float phase = fmodf(dash_pos, period);
                    if (phase < dash_on) {
                        float rem = dash_on - phase;
                        float step = (walked + rem < slen) ? rem : (slen - walked);
                        float t0 = walked / slen, t1 = (walked + step) / slen;
                        raster_segment_cov(cov, bx0, by0, bw, bh,
                                           p0.x + dx * t0, p0.y + dy * t0,
                                           p0.x + dx * t1, p0.y + dy * t1,
                                           hr, peak_scale, cap, cap);
                        walked += step;
                        dash_pos += step;
                    } else {
                        float rem = period - phase;
                        float step = (walked + rem < slen) ? rem : (slen - walked);
                        walked += step;
                        dash_pos += step;
                    }
                }
            }
        }
    }

    const uint8_t *cmask = clip->mask;
    if (base_alpha == 255 && comp == INK_COMP_SRC_OVER && !cmask) {
        uint32_t opaque_c = (argb & 0x00ffffffu) | 0xff000000u;
        for (int ry = 0; ry < bh; ry++) {
            int r0 = g_st_rmin[ry], r1 = g_st_rmax[ry];
            if (r1 < r0) continue;
            uint32_t *drow = s->pixels + (size_t)(by0 + ry) * (size_t)s->w + bx0;
            uint8_t *crow = cov + (size_t)ry * (size_t)bw;
            for (int rx = r0; rx <= r1; rx++) {
                uint8_t c = crow[rx];
                if (!c) continue;
                crow[rx] = 0;
                if (c >= 254) drow[rx] = opaque_c;
                else drow[rx] = blend_src_over(drow[rx], argb, c);
            }
        }
    } else {
        for (int ry = 0; ry < bh; ry++) {
            int r0 = g_st_rmin[ry], r1 = g_st_rmax[ry];
            if (r1 < r0) continue;
            uint32_t *drow = s->pixels + (size_t)(by0 + ry) * (size_t)s->w + bx0;
            uint8_t *crow = cov + (size_t)ry * (size_t)bw;
            const uint8_t *cm = cmask ? (cmask + (size_t)(by0 + ry) * (size_t)s->w + bx0) : NULL;
            for (int rx = r0; rx <= r1; rx++) {
                int c = crow[rx];
                if (!c) continue;
                crow[rx] = 0;
                if (cm) { c = (c * cm[rx] + 127) / 255; if (!c) continue; }
                int sa = (base_alpha * c + 127) / 255;
                if (sa > 0) drow[rx] = blend_pixel(drow[rx], argb, sa, comp);
            }
        }
    }
}

/* ---- Offscreen Surface Blit (Axis-Aligned Fast Path + Full Affine Fallback) ---- */
void ink_draw_image(int dst_id, int src_id,
                    float sx, float sy, float sw, float sh,
                    float dx, float dy, float dw, float dh,
                    const float *mat6, int alpha, int comp) {
    if (dst_id < 0 || dst_id >= g_surface_count || src_id < 0 || src_id >= g_surface_count) return;
    if (sw <= 0.0f || sh <= 0.0f || dw == 0.0f || dh == 0.0f) return;
    int a = clampi(alpha, 0, 255);
    if (a <= 0) return;

    Surface *d = &g_surfaces[dst_id];
    const Surface *s = &g_surfaces[src_id];
    const ClipState *clip = &d->clip_stack[d->clip_top];
    if (clip->x0 >= clip->x1 || clip->y0 >= clip->y1) return;

    /* Check if affine matrix is purely scale+translate (b==0 && c==0) */
    float ma = mat6 ? mat6[0] : 1.0f, mb = mat6 ? mat6[1] : 0.0f;
    float mc = mat6 ? mat6[2] : 0.0f, md = mat6 ? mat6[3] : 1.0f;
    float me = mat6 ? mat6[4] : 0.0f, mf = mat6 ? mat6[5] : 0.0f;

    if (fabsf(mb) < 1e-4f && fabsf(mc) < 1e-4f) {
        float tx0 = ma * dx + me;
        float ty0 = md * dy + mf;
        float tx1 = ma * (dx + dw) + me;
        float ty1 = md * (dy + dh) + mf;
        int flip_x = (tx1 < tx0);
        int flip_y = (ty1 < ty0);
        if (flip_x) { float t = tx0; tx0 = tx1; tx1 = t; }
        if (flip_y) { float t = ty0; ty0 = ty1; ty1 = t; }
        float rw = tx1 - tx0, rh = ty1 - ty0;
        if (rw < 0.5f || rh < 0.5f) return;

        int x0 = maxi(clip->x0, (int)floorf(tx0 + 0.5f));
        int y0 = maxi(clip->y0, (int)floorf(ty0 + 0.5f));
        int x1 = mini(clip->x1, (int)floorf(tx1 + 0.5f));
        int y1 = mini(clip->y1, (int)floorf(ty1 + 0.5f));
        if (x0 >= x1 || y0 >= y1) return;

        /* Fast 1:1 unflipped copy when source & destination pixel grids match */
        if (!flip_x && !flip_y && fabsf(rw - sw) < 0.25f && fabsf(rh - sh) < 0.25f &&
            a == 255 && comp == INK_COMP_SRC_OVER && !clip->mask) {
            int isx = (int)floorf(sx + 0.5f), isy = (int)floorf(sy + 0.5f);
            int ix0 = (int)floorf(tx0 + 0.5f), iy0 = (int)floorf(ty0 + 0.5f);
            for (int py = y0; py < y1; py++) {
                int syi = isy + (py - iy0);
                if (syi < 0 || syi >= s->h) continue;
                int sxi0 = isx + (x0 - ix0);
                int sxi1 = isx + (x1 - ix0);
                int cxl = x0, cxr = x1;
                if (sxi0 < 0) { cxl -= sxi0; sxi0 = 0; }
                if (sxi1 > s->w) { cxr -= (sxi1 - s->w); }
                if (cxl >= cxr) continue;
                const uint32_t *srow = s->pixels + (size_t)syi * (size_t)s->w + sxi0;
                uint32_t *drow = d->pixels + (size_t)py * (size_t)d->w + cxl;
                if (s->opaque) {
                    memcpy(drow, srow, (size_t)(cxr - cxl) * sizeof(uint32_t));
                } else {
                    int cnt = cxr - cxl;
                    for (int i = 0; i < cnt; i++) {
                        uint32_t sc = srow[i];
                        unsigned sa = sc >> 24;
                        if (sa == 255) drow[i] = sc;
                        else if (sa) drow[i] = blend_src_over(drow[i], sc, (int)sa);
                    }
                }
            }
            return;
        }

        /* General scaled/flipped axis-aligned blit */
        float u_step = sw / rw, v_step = sh / rh;
        for (int py = y0; py < y1; py++) {
            float fy = flip_y ? (sy + sh - ((float)py + 0.5f - ty0) * v_step)
                              : (sy + ((float)py + 0.5f - ty0) * v_step);
            int syi = (int)floorf(fy);
            if (syi < 0 || syi >= s->h) continue;
            const uint32_t *srow = s->pixels + (size_t)syi * (size_t)s->w;
            uint32_t *drow = d->pixels + (size_t)py * (size_t)d->w;
            const uint8_t *cm = clip->mask ? (clip->mask + (size_t)py * (size_t)d->w) : NULL;
            for (int px = x0; px < x1; px++) {
                float fx = flip_x ? (sx + sw - ((float)px + 0.5f - tx0) * u_step)
                                  : (sx + ((float)px + 0.5f - tx0) * u_step);
                int sxi = (int)floorf(fx);
                if (sxi < 0 || sxi >= s->w) continue;
                uint32_t sc = srow[sxi];
                int sa = ((int)(sc >> 24) * a + 127) / 255;
                if (cm) sa = (sa * cm[px] + 127) / 255;
                if (sa > 0) drow[px] = blend_pixel(drow[px], sc, sa, comp);
            }
        }
        return;
    }

    /* Full rotated/sheared affine blit via inverse mapping */
    float det = ma * md - mb * mc;
    if (fabsf(det) < 1e-6f) return;
    float inv_det = 1.0f / det;
    float ia =  md * inv_det, ib = -mb * inv_det;
    float ic = -mc * inv_det, id =  ma * inv_det;

    float cx[4], cy[4];
    xform_pt(mat6, dx, dy, &cx[0], &cy[0]);
    xform_pt(mat6, dx + dw, dy, &cx[1], &cy[1]);
    xform_pt(mat6, dx + dw, dy + dh, &cx[2], &cy[2]);
    xform_pt(mat6, dx, dy + dh, &cx[3], &cy[3]);
    float minx = fminf(fminf(cx[0], cx[1]), fminf(cx[2], cx[3]));
    float maxx = fmaxf(fmaxf(cx[0], cx[1]), fmaxf(cx[2], cx[3]));
    float miny = fminf(fminf(cy[0], cy[1]), fminf(cy[2], cy[3]));
    float maxy = fmaxf(fmaxf(cy[0], cy[1]), fmaxf(cy[2], cy[3]));
    int x0 = maxi(clip->x0, (int)floorf(minx));
    int y0 = maxi(clip->y0, (int)floorf(miny));
    int x1 = mini(clip->x1, (int)ceilf(maxx));
    int y1 = mini(clip->y1, (int)ceilf(maxy));
    if (x0 >= x1 || y0 >= y1) return;

    float inv_dw = sw / dw, inv_dh = sh / dh;
    for (int py = y0; py < y1; py++) {
        float qy = (float)py + 0.5f - mf;
        uint32_t *drow = d->pixels + (size_t)py * (size_t)d->w;
        const uint8_t *cm = clip->mask ? (clip->mask + (size_t)py * (size_t)d->w) : NULL;
        for (int px = x0; px < x1; px++) {
            float qx = (float)px + 0.5f - me;
            float lx = ia * qx + ic * qy;
            float ly = ib * qx + id * qy;
            float u = (lx - dx) * inv_dw;
            float v = (ly - dy) * inv_dh;
            if (u < 0.0f || u >= sw || v < 0.0f || v >= sh) continue;
            int sxi = (int)floorf(sx + u), syi = (int)floorf(sy + v);
            if (sxi < 0 || sxi >= s->w || syi < 0 || syi >= s->h) continue;
            uint32_t sc = s->pixels[(size_t)syi * (size_t)s->w + sxi];
            int sa = ((int)(sc >> 24) * a + 127) / 255;
            if (cm) sa = (sa * cm[px] + 127) / 255;
            if (sa > 0) drow[px] = blend_pixel(drow[px], sc, sa, comp);
        }
    }
}

/* Cels are immutable and trimmed. Keep only a small working set of recently
   used poses. An ID is borrowed for the immediate draw, never retained in JS. */
#include <atlas.h>
#include <type.h>
typedef struct { int key, surface; unsigned stamp; } CelSlot;
static CelSlot cache[42];
static unsigned tick;
void ink_drop_cache(void) {
    for(int i=0;i<42;i++) if(cache[i].stamp) {
        ink_surface_resize(cache[i].surface,1,1);
        cache[i].key=-1;
        cache[i].stamp=1;
    }
}
int ink_cel(int key) {
    if(key<0 || key>=N_CELS)return -1;
    CelSlot *slot=cache;
    for(int i=0;i<42;i++){
        CelSlot *s=cache+i;
        if(s->stamp && s->key==key){s->stamp=++tick;return s->surface;}
        if(s->stamp < slot->stamp)slot=s;
    }
    const unsigned *spec=cell_info[key];
    unsigned offset=spec[0],len=spec[1],w=spec[2],h=spec[3];
    if(offset>=ASSET_SIZE || len>ASSET_SIZE-offset)return -1;
    int id=slot->stamp?ink_surface_resize(slot->surface,w,h):ink_surface_create(w,h);
    if(id<0)return -1;
    const uint8_t *p=assets+offset,*end=p+len;
    uint32_t *px=ink_surface_pixels(id);
    unsigned total=w*h,n=0,opaque=1;
    while(n<total && p<end) {
        unsigned tag=*p++,cnt=(tag&127)+1;
        if(cnt>total-n || (size_t)(end-p)<((tag&128)?2:cnt*2))return -1;
        for(unsigned i=0;i<cnt;i++) {
            unsigned l=p[0],a=p[1];
            if(a!=255)opaque=0;
            unsigned blue=l<32?l+2:l>244?l-1:l;
            px[n++]=(a<<24)|(l<<16)|(l<<8)|blue;
            if(!(tag&128))p+=2;
        }
        if(tag&128)p+=2;
    }
    if(n!=total || p!=end)return -1;
    g_surfaces[id].opaque=opaque;
    *slot=(CelSlot){key,id,++tick};
    return id;
}

/* Glyph coverage comes from the same sans-serif face as the browser HUD.
   Two atlas sizes keep small labels legible. The transform includes italics,
   fixed baselines, rotation and left/centre/right alignment. */
static int glyph(const unsigned char **p){
    int cp=*(*p)++;
    if(cp>=32 && cp<127)return cp-32;
    if(cp>=192) {
        int count=cp<224?1:cp<240?2:3;
        cp&=127>>(count+1);
        for(int i=0;i<count && (**p&192)==128;i++)cp=cp*64+(*(*p)++&63);
    }
    for(int i=95;i<N_CHARS;i++)if(points[i]==cp)return i;
    return 0;
}
static float advances(const char *text,float size,const struct Font *font){
    float width=0;
    const unsigned char *p=(const unsigned char*)text;
    while(*p)width+=font->advance[glyph(&p)];
    return width*size/font->size;
}
float ink_measure_text(const char *text,float size){return advances(text,size,&fonts[2]);}
void ink_draw_text(int id,const char *text,float x,float y,float size,
                   const float *m,uint32_t argb,int alpha,int align,
                   int baseline,int style,float stroke_w,int comp){
    if(id<0 || id>=g_surface_count || !m || !text || size<=0)return;
    int a=(int)(argb>>24)*clampi(alpha,0,255)/255;
    if(!a)return;
    Surface *s=&g_surfaces[id];
    ClipState *clip=&s->clip_stack[s->clip_top];
    float det=m[0]*m[3]-m[1]*m[2];
    if(fabsf(det)<1e-6f)return;
    float physical=sqrtf(fabsf(det))*size;
    const struct Font *font=&fonts[(physical<=19?0:2)+((style&2)?1:0)];
    const float k=size/font->size,adv=advances(text,size,font);
    const int tile=font->tile,stride=tile*16;
    if(align==1)x-=adv*.5f;
    else if(align==2)x-=adv;
    if(baseline==0)y+=size*.90f;
    else if(baseline==1)y+=size*.349f;
    else if(baseline==3)y-=size*.21f;
    float ia=m[3]/(det*k),ib=-m[1]/(det*k),ic=-m[2]/(det*k),ii=m[0]/(det*k);
    float ax=m[0]*k*tile,ay=m[1]*k*tile,bx=m[2]*k*tile,by=m[3]*k*tile;
    const unsigned char *p=(const unsigned char*)text;
    while(*p){
        int code=glyph(&p);
        float u,v;
        xform_pt(m,x-k*font->x,y-k*font->y,&u,&v);
        x+=k*font->advance[code];
        if(!code)continue;
        int x0=maxi(clip->x0,(int)floorf(u+fminf(0,ax)+fminf(0,bx)));
        int x1=mini(clip->x1,(int)ceilf(u+fmaxf(0,ax)+fmaxf(0,bx)));
        int y0=maxi(clip->y0,(int)floorf(v+fminf(0,ay)+fminf(0,by)));
        int y1=mini(clip->y1,(int)ceilf(v+fmaxf(0,ay)+fmaxf(0,by)));
        const uint8_t *base=assets+font->offset+tile*(code%16+(code/16)*stride);
        for(int py=y0;py<y1;py++)for(int px=x0;px<x1;px++){
            float rx=px+.5f-u,ry=py+.5f-v;
            float fx=rx*ia+ry*ic-.5f,fy=rx*ib+ry*ii-.5f;
            if(fx<0 || fy<0 || fx>=tile-1 || fy>=tile-1) continue;
            int ix=(int)fx,iy=(int)fy;
            fx-=ix;fy-=iy;
            const uint8_t *q=base+iy*stride+ix;
            float top=q[0]+fx*(q[1]-q[0]),btm=q[stride]+fx*(q[stride+1]-q[stride]);
            int coverage=(int)(top+fy*(btm-top)+.5f);
            if(!coverage)continue;
            int i=py*s->w+px;
            if(clip->mask)coverage=coverage*clip->mask[i]/255;
            s->pixels[i]=blend_pixel(s->pixels[i],argb,coverage*a/255,comp);
        }
    }
}
