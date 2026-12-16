// Export the playable character in a pose specific to the cover.
#include "engine.c"
#include <stdio.h>
static void emitMesh(const char*name,const Bind*verts,int n,const uint16_t*indices,int totalIndex){
 printf("%s %d %d\n",name,n,totalIndex/3);
 for(int i=0;i<n;i++){
  Bind b=verts[i];Vec p=vmix(place(b.b,bones[b.j]),place(b.a,bones[b.i]),b.t/255.f);
  printf("%.6f %.6f %.6f %d\n",p.x,p.z,p.y,b.material);
 }
 for(int i=0;i<totalIndex;i+=3)printf("%d %d %d\n",indices[i],indices[i+2],indices[i+1]);
}
#define DUMP(v) emitMesh(#v,v##Points,sizeof(v##Points)/sizeof(Bind),v##Faces,sizeof(v##Faces)/sizeof(uint16_t))
int main(void){
 me.ang=PI*.5f;me.idle=.43f;perform(&me,0);
 Joint spine=bones[1];
 Vec s=bones[11].p;
 Vec el=off(s,norm(Q(-.86f,-.41f,.309f)),.302f);
 Vec h=norm(Q(-.68f,-.32f,.501f));
 bones[11]=sleeve(spine,s,norm(vs(s,el)));
 bones[12]=sleeve(bones[11],el,vm(h,-1));
 Vec grip=off(el,h,.331f);
 fprintf(stderr,"hand %.3f %.3f %.3f\n",grip.x,grip.z,grip.y);
 s=bones[6].p;
 el=off(s,norm(Q(.249f,-1,-.06f)),.302f);
 bones[6]=sleeve(spine,s,norm(vs(s,el)));
 bones[7]=sleeve(bones[6],el,norm(Q(.09f,1,-.39f)));
 bones[2]=orient(bones[2].p,Q(-.87f,-.051f,-.46f),Q(-.153f,.972f,.163f));
 DUMP(jacket);DUMP(face);DUMP(hands);DUMP(hair);DUMP(shoes);
}
