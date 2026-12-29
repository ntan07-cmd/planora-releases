// Windows Hello desktop interop. Success requires a completed, verified consent operation.
#define UNICODE
#define _UNICODE
#include <windows.h>
#include <stdint.h>
typedef struct { void **vt; } Object;
typedef HRESULT (WINAPI *Request)(Object*, HWND, void*, const GUID*, Object**);
typedef HRESULT (WINAPI *Query)(Object*,const GUID*,Object**);
typedef HRESULT (WINAPI *IntResult)(Object*,int*);
static const GUID verifier={0x39e050c3,0x4e74,0x441a,{0x8d,0xc0,0xb8,0x11,4,0xdf,0x94,0x9c}};
static const GUID result={0xfd596ffd,0x2318,0x558f,{0x9d,0xbe,0xd2,0x1d,0xf4,0x37,0x64,0xa5}};
static const GUID info={0x36,0,0,{0xc0,0,0,0,0,0,0,0x46}};
typedef HRESULT (WINAPI *Init)(unsigned);
typedef HRESULT (WINAPI *MakeString)(const WCHAR*,UINT32,void**);
typedef HRESULT (WINAPI *GetFactory)(void*,const GUID*,Object**);
int WINAPI WinMain(HINSTANCE h,HINSTANCE prev,LPSTR args,int show){
 HMODULE base=LoadLibraryExW(L"combase.dll",NULL,LOAD_LIBRARY_SEARCH_SYSTEM32);
 if(!base)return 2;
 Init init=(Init)GetProcAddress(base,"RoInitialize");
 MakeString make=(MakeString)GetProcAddress(base,"WindowsCreateString");
 GetFactory factory=(GetFactory)GetProcAddress(base,"RoGetActivationFactory");
 if(!init||!make||!factory||FAILED(init(1))) return 2;
 const WCHAR name[]=L"Windows.Security.Credentials.UI.UserConsentVerifier";
 const WCHAR message[]=L"Planora \u00b7 X\u00e1c minh \u0111\u1ec3 \u0111\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u";
 void *cls=NULL,*text=NULL;
 Object *v=NULL,*op=NULL,*status=NULL;
 if(FAILED(make(name,lstrlenW(name),&cls))||FAILED(make(message,lstrlenW(message),&text))||
    FAILED(factory(cls,&verifier,&v))||!v) return 2;
 HWND owner=CreateWindowExW(WS_EX_TOOLWINDOW,L"STATIC",L"Planora",WS_POPUP|WS_VISIBLE,
  GetSystemMetrics(SM_CXSCREEN)/2,GetSystemMetrics(SM_CYSCREEN)/2,1,1,NULL,NULL,h,NULL);
 if(!owner)return 2;
 SetForegroundWindow(owner);
 if(FAILED(((Request)v->vt[6])(v,owner,text,&result,&op))||!op||
    FAILED(((Query)op->vt[0])(op,&info,&status))||!status)return 2;
 for(int i=0;i<1200;i++){
  MSG m;
  while(PeekMessageW(&m,NULL,0,0,PM_REMOVE)){TranslateMessage(&m);DispatchMessageW(&m);}
  int state=-1,verified=-1;
  if(FAILED(((IntResult)status->vt[7])(status,&state))) return 2;
  if(state==1)return SUCCEEDED(((IntResult)op->vt[8])(op,&verified))&&verified==0?0:1;
  if(state!=0)return 1;
  Sleep(100);
 }
 return 1;
}
