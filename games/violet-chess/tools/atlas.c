// Print a 1-bit portable graymap of the same parts used in live frames.
#include "game.h"
#include <stdio.h>
int main(void){
    l.h=276;box(0,0,W,l.h,1);
    for(int i=0;i<6;i++){
        int x=30+i*60;
        for(int j=0;j<4;j++){
            int y=16+j*65;
            int side=j<2?-1:1;
            box(x-28,y,56,55,1);
            if(j==0||j==3){
                box(x-28,y,56,55,0);
                for(int a=x-28;a<x+28;a++)for(int b=y;b<y+55;b++)if((a+2*b)%11==0)dot(a,b,1);
            }
            Actor a={.piece=side*(i+1),.x=x,.y=y+49,.face=1-j%2,.flip=i>2?-1:1,.step=-1,.id=-1};
            actor(a);
        }
        center(x,4,names[i+1],0);
    }
    for(int j=0;j<4;j++)center(180,16+55+65*j+1,j==0?"Black   /   Front":j==1?"Black   /   Back":j==2?"White   /   Front":"White   /   Back",0);
    printf("P5\n%d %d\n255\n",W,l.h);
    for(int y=0;y<l.h;y++)for(int x=0;x<W;x++)putchar(255*pixels[y][x]);
}
