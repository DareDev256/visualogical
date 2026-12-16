// Tells the running window to show or tuck itself, in a few milliseconds: no second copy of the app has to start.
//   toggle PORT [url]     exit 0: the window took it; 3: no window is running (the caller starts the app)
#include <CoreFoundation/CoreFoundation.h>
int main(int n, char **a) {
  if (n < 2) return 2;
  CFStringRef name = CFStringCreateWithCString(NULL, a[1], kCFStringEncodingUTF8);
  CFMessagePortRef port = CFMessagePortCreateRemote(NULL, name);
  if (!port) return 3;
  const char *url = n > 2 ? a[2] : "";
  CFDataRef body = CFDataCreate(NULL, (const UInt8 *)url, strlen(url)), back = NULL;
  return CFMessagePortSendRequest(port, 1, body, 1, 2, kCFRunLoopDefaultMode, &back) == kCFMessagePortSuccess ? 0 : 3;
}
