#pragma once
// Standalone, value-type chess library. A1 is 0, H8 is 63. Positive is White.
typedef signed char I8;
typedef unsigned char U8;
enum {PAWN=1, KNIGHT, BISHOP, ROOK, QUEEN, KING};
enum {PLAY, MATE, STALE, MATERIAL, FIFTY, REPEAT};
typedef struct { I8 b[64], turn, rights, ep; int half; } Position;
typedef struct { I8 from,to,promo; } Move;
typedef struct { int n; Move m[256]; } List;
static inline int mag(int x){return x<0?-x:x;}
static inline int file(int sq){return sq&7;}
static inline int rank(int sq){return sq>>3;}
static inline int sq(int x,int y){return y*8+x;}
Position start(void);
int check(const Position *p);
int capture(const Position *p,Move m);
Position after(Position p,Move m);
List legal(const Position *p);
int state(const Position *line,int ply,const List *moves);
Move computer(const Position *p, List moves);
void san(const Position *p, const List *moves, Move m, char *out);
