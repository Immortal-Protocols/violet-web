// Small AppKit window for the Violet Mac host protocol. The child process is the
// same Rust app as the handset build, compiled with Violet's host device adapter.
#import <Cocoa/Cocoa.h>
#import <sys/socket.h>
#import <sys/un.h>
#import <sys/mman.h>
#import <fcntl.h>
#import <unistd.h>
enum { W = 1504, H = 720 };
static int makeSocket(NSString *dir, NSString *name) {
    int fd=socket(AF_UNIX,SOCK_STREAM,0);
    struct sockaddr_un addr={0};
    addr.sun_family=AF_UNIX;
    NSString *file=[dir stringByAppendingPathComponent:name];
    strlcpy(addr.sun_path,file.fileSystemRepresentation,sizeof(addr.sun_path));
    if (fd<0 || bind(fd,(struct sockaddr*)&addr,sizeof(addr)) || listen(fd,1)) return -1;
    fcntl(fd,F_SETFD,FD_CLOEXEC);
    return fd;
}
@interface Table:NSView <NSApplicationDelegate,NSWindowDelegate>{
    NSWindow *_hostWindow;
    NSTask *_game;
    NSString *_session;
    uint32_t *_pixels;
    uint32_t *_screen;
    int _touch;
    BOOL _closing;
}
@end
@implementation Table
-(BOOL)isFlipped{return YES;}
-(BOOL)acceptsFirstMouse:(NSEvent*)e{return YES;}
-(BOOL)acceptsFirstResponder{return YES;}
-(void)drawRect:(NSRect)dirty{
    if(!_pixels)return;
    CGContextRef g=NSGraphicsContext.currentContext.CGContext;
    CGColorSpaceRef cs=CGColorSpaceCreateDeviceRGB();
    CGDataProviderRef data=CGDataProviderCreateWithData(NULL,_pixels,W*H*4,NULL);
    CGImageRef frame=CGImageCreate(W,H,8,32,W*4,cs,kCGBitmapByteOrder32Little|kCGImageAlphaNoneSkipFirst,data,NULL,false,kCGRenderingIntentDefault);
    CGContextSetInterpolationQuality(g,kCGInterpolationNone);
    CGContextTranslateCTM(g,0,self.bounds.size.height);
    CGContextScaleCTM(g,1,-1);
    CGContextDrawImage(g,self.bounds,frame);
    CGImageRelease(frame);
    CGDataProviderRelease(data);
    CGColorSpaceRelease(cs);
}
-(void)event:(uint16_t)kind at:(NSPoint)pt value:(int)value{
    if(_touch<=0)return;
    int x=MAX(0,MIN(W-1,(int)(pt.x*W/self.bounds.size.width)));
    int y=MAX(0,MIN(H-1,(int)(pt.y*H/self.bounds.size.height)));
    int32_t msg[6]={0,0,kind,H-1-y,x+72,value};
    send(_touch,msg,sizeof(msg),0);
}
-(void)mouseDown:(NSEvent*)e{[self event:1 at:[self convertPoint:e.locationInWindow fromView:nil] value:0];}
-(void)mouseDragged:(NSEvent*)e{[self event:2 at:[self convertPoint:e.locationInWindow fromView:nil] value:0];}
-(void)mouseUp:(NSEvent*)e{[self event:3 at:[self convertPoint:e.locationInWindow fromView:nil] value:0];}
-(void)windowDidMiniaturize:(NSNotification*)n{[self event:7 at:NSZeroPoint value:2];}
-(void)windowDidDeminiaturize:(NSNotification*)n{[self event:7 at:NSZeroPoint value:1];}
-(void)windowWillClose:(NSNotification*)n{[NSApp terminate:nil];}
-(void)applicationWillTerminate:(NSNotification*)n{
    _closing=YES;
    if(_game.running){
        [self event:7 at:NSZeroPoint value:3];
        if(_touch>0)shutdown(_touch,SHUT_RDWR);
        [_game terminate];
    }
    if(_session)[[NSFileManager defaultManager] removeItemAtPath:_session error:NULL];
}
-(void)fail:(NSString*)reason{
    NSAlert *alert=[[NSAlert alloc]init];
    alert.messageText=@"Could not start Ironclad";
    alert.informativeText=reason;
    [alert runModal];[NSApp terminate:nil];
}
-(void)applicationDidFinishLaunching:(NSNotification*)n{
    signal(SIGPIPE,SIG_IGN);
    char dir[]="/tmp/ironclad-XXXXXX";
    if(!mkdtemp(dir)){[self fail:@"Temporary storage unavailable."];return;}
    _session=[NSString stringWithUTF8String:dir];
    NSString *file=[_session stringByAppendingPathComponent:@"screen.bgra"];
    int f=open(file.fileSystemRepresentation,O_RDWR|O_CREAT|O_CLOEXEC,0600);
    if(f<0||ftruncate(f,720*1600*4)){[self fail:@"Cannot create Violet screen."];return;}
    _screen=mmap(NULL,720*1600*4,PROT_READ,MAP_SHARED,f,0);
    close(f);
    _pixels=calloc(W*H,4);
    int touch=makeSocket(_session,@"events.sock");
    int frames=makeSocket(_session,@"present.sock");
    if(touch<0||frames<0||_screen==MAP_FAILED||!_pixels){[self fail:@"Cannot open the local Violet display."];return;}
    NSRect area=NSScreen.mainScreen.visibleFrame;
    CGFloat z=MIN(1.,MIN((area.size.width-100.)/W,(area.size.height-96.)/H));
    if(z>0.75&&z<1.)z=0.75;
    NSRect bounds=NSMakeRect(0,0,W*z,H*z);
    _hostWindow=[[NSWindow alloc] initWithContentRect:bounds styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskClosable|NSWindowStyleMaskResizable|NSWindowStyleMaskMiniaturizable backing:NSBackingStoreBuffered defer:NO];
    _hostWindow.title=@"Ironclad Chess  ·  Violet OS";
    _hostWindow.releasedWhenClosed=NO;
    _hostWindow.contentAspectRatio=NSMakeSize(W,H);
    _hostWindow.contentMinSize=NSMakeSize(W/2,H/2);
    _hostWindow.delegate=self;
    _hostWindow.contentView=self;
    [_hostWindow center];[_hostWindow makeKeyAndOrderFront:nil];
    [NSApp activateIgnoringOtherApps:YES];
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INTERACTIVE,0),^{
        int fd=accept(touch,NULL,NULL);close(touch);
        dispatch_async(dispatch_get_main_queue(),^{self->_touch=fd;[self event:7 at:NSZeroPoint value:1];});
    });
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INTERACTIVE,0),^{
        int fd=accept(frames,NULL,NULL);close(frames);
        int32_t r[4];
        while(recv(fd,r,sizeof(r),MSG_WAITALL)==sizeof(r)){
            const int32_t *v=r; dispatch_sync(dispatch_get_main_queue(),^{
                int x0=MAX(0,v[1]-72),x1=MIN(W,v[1]+v[3]-72);
                int y0=MAX(0,H-v[0]-v[2]),y1=MIN(H,H-v[0]);
                for(int y=y0;y<y1;y++)for(int x=x0;x<x1;x++)
                    self->_pixels[y*W+x]=self->_screen[(x+72)*720+H-1-y];
                [self setNeedsDisplay:YES];
            });
        }
        close(fd);
    });
    NSString *resource=NSBundle.mainBundle.resourcePath;
    NSString *data=[NSSearchPathForDirectoriesInDomains(NSApplicationSupportDirectory,NSUserDomainMask,YES).firstObject stringByAppendingPathComponent:@"Ironclad Chess"];
    NSDictionary *env=@{@"VIOLET_HOST_DATA":data,@"VIOLET_HOST_SESSION":_session,@"VIOLET_HOST_APP":@"ironclad",@"DYLD_LIBRARY_PATH":resource};
    _game=[NSTask new];
    _game.executableURL=[NSURL fileURLWithPath:[resource stringByAppendingPathComponent:@"ironclad"]];
    _game.environment=env;
    __weak Table *weakSelf=self;
    _game.terminationHandler=^(NSTask *t){dispatch_async(dispatch_get_main_queue(),^{Table *view=weakSelf;if(view&&!view->_closing)[view fail:@"The native game process ended."];});};
    NSError *error=nil;
    if(![_game launchAndReturnError:&error])[self fail:error.localizedDescription];
}
@end
int main(){
    @autoreleasepool{
        NSApplication *app=[NSApplication sharedApplication];
        [app setActivationPolicy:NSApplicationActivationPolicyRegular];
        Table *table=[[Table alloc]initWithFrame:NSMakeRect(0,0,W,H)];
        app.delegate=table;
        NSMenu *bar=[[NSMenu alloc]init];
        NSMenuItem *item=[bar addItemWithTitle:@"Ironclad" action:nil keyEquivalent:@""];
        NSMenu *menu=[[NSMenu alloc]initWithTitle:@"Ironclad"];
        [menu addItemWithTitle:@"Quit Ironclad Chess" action:@selector(terminate:) keyEquivalent:@"q"];
        item.submenu=menu;app.mainMenu=bar;
        [app run];
    }
}
