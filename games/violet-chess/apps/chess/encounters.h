// Rows are attackers. Columns are capturable defenders. Lengths in 24 Hz frames.
// One line describes the defender's first response, the attacker's gesture,
// the exit, the recognition hold and the recovery after the gesture.
typedef struct { char name[26]; int reply,gesture,exit,wait,hold; } Script;
enum {LOOK,BOW,BRACE,REAR,STARTLE,PEEK};
enum {YIELD,SALUTE,SWEEP,VAULT,STAMP,REIN,PREACH,POINT,KNOCK,RUMBLE,SHOVE,CURTSY,DECREE,SPIN,COMMAND,ORBIT};

static const Script scripts[6][5]={
  {{"After you",BOW,YIELD,MISS,7,9},
   {"False start",REAR,SALUTE,HOP,5,7},
   {"Interrupted blessing",BOW,KNOCK,WHEEL,10,5},
   {"Knock twice",PEEK,KNOCK,TUMBLE,8,12},
   {"Wrong procession",LOOK,SALUTE,FOLD,12,8}},
  {{"Hurdles",STARTLE,VAULT,FOLD,5,6},
   {"The double take",REAR,REIN,HOP,9,12},
   {"Low bridge",BOW,VAULT,WHEEL,7,7},
   {"Hoof beats",BRACE,STAMP,TUMBLE,11,6},
   {"Royal escort",LOOK,REIN,MISS,9,10}},
  {{"Late for chapel",BOW,POINT,MISS,8,6},
   {"Quiet, please",REAR,PREACH,FOLD,8,11},
   {"Two sermons",BOW,PREACH,SHRINK,14,8},
   {"Fault line",PEEK,POINT,TUMBLE,12,7},
   {"Turn of phrase",STARTLE,SWEEP,WHEEL,7,9}},
  {{"Make way",LOOK,RUMBLE,HOP,5,9},
   {"Road block",REAR,SHOVE,WHEEL,6,7},
   {"Folding screen",BRACE,SHOVE,FOLD,7,6},
   {"Subsidence",PEEK,RUMBLE,TUMBLE,13,11},
   {"Curtain call",BOW,RUMBLE,SHRINK,10,10}},
  {{"The royal bow",STARTLE,DECREE,FOLD,11,13},
   {"Carousel",REAR,SPIN,WHEEL,8,7},
   {"Court etiquette",BOW,CURTSY,SHRINK,12,9},
   {"Drawbridge",PEEK,DECREE,TUMBLE,10,8},
   {"Last dance",LOOK,SPIN,MISS,11,11}},
  {{"Dismissed",BOW,COMMAND,MISS,13,7},
   {"Round table",BRACE,ORBIT,WHEEL,8,9},
   {"Kneel",LOOK,COMMAND,FOLD,10,12},
   {"Foundation stone",PEEK,STAMP,TUMBLE,9,7},
   {"The last word",STARTLE,ORBIT,SHRINK,15,12}}
};
// Half-cycle duration, stride in screen pixels, head lead and coat sway.
static const int gait[7][4]={{0},{5,6,1,1},{4,9,2,1},{7,6,1,0},{7,5,0,2},{6,7,1,0},{8,6,1,1}};
// Common beats. Override per matchup with the wait and hold above.
typedef struct {int notice,side,firstHold,secondHold,ready,act,decree,leave,bow,home,rest;} Timing;
static const Timing framesPerBeat={6,10,6,8,10,9,14,16,25,12,6};
