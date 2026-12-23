// System authentication, performed outside the renderer. No account password is read.
#include <dlfcn.h>
#include <unistd.h>
#include <stdatomic.h>
typedef void *Obj;
static atomic_int verdict = 0;
int main(void) {
 if (!dlopen("/System/Library/Frameworks/LocalAuthentication.framework/LocalAuthentication", RTLD_NOW|RTLD_GLOBAL)) return 2;
 Obj (*get)(const char*)=dlsym(RTLD_DEFAULT,"objc_getClass");
 Obj (*sel)(const char*)=dlsym(RTLD_DEFAULT,"sel_registerName");
 void *msg=dlsym(RTLD_DEFAULT,"objc_msgSend");
 if (!get||!sel||!msg) return 2;
 Obj ctx=((Obj(*)(Obj,Obj))msg)(get("LAContext"),sel("new"));
 Obj reason=((Obj(*)(Obj,Obj,const char*))msg)(get("NSString"),sel("stringWithUTF8String:"),"Xác minh để đặt lại mật khẩu Planora trên máy này.");
 if(!ctx||!reason)return 2;
 // LAPolicyDeviceOwnerAuthentication = 2, includes the Mac login password.
 void (^reply)(signed char,Obj)=^(signed char ok, Obj e){atomic_store(&verdict,ok?1:-1);};
 ((void(*)(Obj,Obj,long,Obj,void (^)(signed char,Obj)))msg)(ctx,sel("evaluatePolicy:localizedReason:reply:"),2,reason,reply);
 for(int i=0; i<1200 && !atomic_load(&verdict); ++i)usleep(100000);
 return atomic_load(&verdict)==1?0:1;
}
