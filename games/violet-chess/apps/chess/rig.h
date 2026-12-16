#pragma once
// Distances in logical pixels above the centre of the feet.
// The last column registers the hand against the shoulder line.
typedef struct {
    int spread,hip,coat,face,nape,crest,hand;
} Rig;
static const Rig joints[7]={
    // feet  hip  coat front back crown hand
    {0},
    {  4,    9,   5,   18,   18,   0,   12}, // pawn
    {  8,   12,   7,   27,   27,  37,   21}, // knight
    {  4,    9,   2,   17,   21,  28,   18}, // bishop
    {  6,    9,   4,   18,   18,   0,   12}, // rook
    {  4,    8,   1,   20,   14,  30,   18}, // queen
    {  5,    9,   3,   17,   21,  29,   17}, // king
};
