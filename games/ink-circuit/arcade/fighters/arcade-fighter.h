#ifndef WW_ARCADE_FIGHTER_H
#define WW_ARCADE_FIGHTER_H
#include "quickjs.h"
void ww_arcade_fighters_register(JSContext *ctx, JSValueConst global);
void ww_arcade_fighters_target(int surface);
#endif
