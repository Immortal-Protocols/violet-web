// PNG encoding for the app icon drawn by highmoon --icon.
#import <CoreGraphics/CoreGraphics.h>
#import <Foundation/Foundation.h>
#import <ImageIO/ImageIO.h>
int main(void) {
    @autoreleasepool {
        CGColorSpaceRef cs = CGColorSpaceCreateDeviceRGB();
        for (int w = 16; w <= 512; w *= 2) {
            if (w == 64)
                continue;
            for (int scale = 1; scale <= 2; scale++) {
                int n = w * scale;
                NSData *data =
                    [NSData dataWithContentsOfFile:[NSString stringWithFormat:@"icon%d.bgra", n]];
                if (data.length != n * n * 4)
                    return 1;
                CGDataProviderRef dp = CGDataProviderCreateWithCFData((CFDataRef)data);
                CGImageRef image =
                    CGImageCreate(n, n, 8, 32, n * 4, cs,
                                  kCGBitmapByteOrder32Little | kCGImageAlphaPremultipliedFirst, dp,
                                  NULL, false, kCGRenderingIntentDefault);
                NSString *path = [NSString
                    stringWithFormat:@"Moon.iconset/icon_%dx%d%@.png", w, w, scale == 1 ? @"" : @"@2x"];
                CGImageDestinationRef out = CGImageDestinationCreateWithURL(
                    (CFURLRef)[NSURL fileURLWithPath:path], CFSTR("public.png"), 1, NULL);
                CGImageDestinationAddImage(out, image, NULL);
                if (!CGImageDestinationFinalize(out))
                    return 1;
                CFRelease(out);
                CGImageRelease(image);
                CGDataProviderRelease(dp);
            }
        }
        CGColorSpaceRelease(cs);
        return 0;
    }
}
