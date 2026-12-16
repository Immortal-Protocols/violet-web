#ifndef INK_RASTER_H
#define INK_RASTER_H

#include <stdint.h>
#include <stddef.h>

#ifdef __cplusplus
extern "C" {
#endif

/* Path command opcodes encoded as float32 inside the JS->C command stream. */
enum {
    INK_CMD_MOVE  = 1, /* x, y */
    INK_CMD_LINE  = 2, /* x, y */
    INK_CMD_QUAD  = 3, /* cx, cy, x, y */
    INK_CMD_CUBIC = 4, /* c1x, c1y, c2x, c2y, x, y */
    INK_CMD_CLOSE = 5  /* (no args) */
};

/* Composite operators */
enum {
    INK_COMP_SRC_OVER = 0,
    INK_COMP_MULTIPLY = 1,
    INK_COMP_DST_OUT  = 2
};

/* Line cap & join modes */
enum {
    INK_CAP_BUTT   = 0,
    INK_CAP_ROUND  = 1,
    INK_CAP_SQUARE = 2
};

enum {
    INK_JOIN_MITER = 0,
    INK_JOIN_ROUND = 1,
    INK_JOIN_BEVEL = 2
};

/* Fill rules */
enum {
    INK_FILL_NONZERO = 0,
    INK_FILL_EVENODD = 1
};

/* Surface management */
int       ink_surface_create(int w, int h);
int       ink_surface_resize(int id, int w, int h);
int       ink_surface_width(int id);
int       ink_surface_height(int id);
uint32_t *ink_surface_pixels(int id);
void      ink_surface_clear(int id);

/* Clip stack per surface */
void ink_clip_push(int id);
void ink_clip_pop(int id);
void ink_clip_rect(int id, float x, float y, float w, float h);
void ink_clip_path(int id, const float *cmds, int count, const float *mat6, int fill_rule);

/* Fast solid / pattern rectangles */
void ink_fill_rect(int id, float x, float y, float w, float h,
                   uint32_t argb, int pat_id, int alpha, int comp);
void ink_clear_rect(int id, float x, float y, float w, float h);

/* Anti-aliased vector path fill & stroke */
void ink_path_fill(int id, const float *cmds, int count, const float *mat6,
                   uint32_t argb, int pat_id, int fill_rule, int alpha, int comp);
void ink_path_stroke(int id, const float *cmds, int count, const float *mat6,
                     uint32_t argb, float line_width, int cap, int join,
                     float dash_on, float dash_off, int alpha, int comp);

/* Offscreen canvas blit with full 2D affine matrix (or fast axis-aligned path) */
void ink_draw_image(int dst_id, int src_id,
                    float sx, float sy, float sw, float sh,
                    float dx, float dy, float dw, float dh,
                    const float *mat6, int alpha, int comp);

/* Filtered glyph masks for HUD labels and replay controls */
void  ink_draw_text(int id, const char *text, float x, float y, float size,
                    const float *mat6, uint32_t argb, int alpha, int align,
                    int baseline, int stroke_only, float stroke_w, int comp);
float ink_measure_text(const char *text, float size);

#ifdef __cplusplus
}
#endif

#endif /* INK_RASTER_H */
