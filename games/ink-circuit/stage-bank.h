// Native stage artwork, with one decoded background cache.
#ifndef WW_STAGE_BANK_H
#define WW_STAGE_BANK_H
#include "quickjs.h"
void ww_stages_register(JSContext *ctx,JSValueConst global);
void ww_stages_target(int surface);
#endif
