// Launch a verified NSIS package with the user's normal shell security checks.
#define UNICODE
#define _UNICODE
#include <windows.h>
#include <shellapi.h>
#include <objbase.h>
int WINAPI WinMain(HINSTANCE h,HINSTANCE prev,LPSTR args,int show){
 int count=0;
 LPWSTR *argv=CommandLineToArgvW(GetCommandLineW(),&count);
 if(!argv||count!=2)return 2;
 if(FAILED(CoInitializeEx(NULL,COINIT_APARTMENTTHREADED)))return 3;
 SHELLEXECUTEINFOW s={0};
 s.cbSize=sizeof s;
 s.fMask=SEE_MASK_NOCLOSEPROCESS|SEE_MASK_NOASYNC;
 s.lpVerb=L"open";
 s.lpFile=argv[1];
 s.lpParameters=L"/S";
 s.nShow=SW_SHOWNORMAL;
 DWORD code=1;
 if(ShellExecuteExW(&s)&&s.hProcess){
  if(WaitForSingleObject(s.hProcess,INFINITE)==WAIT_OBJECT_0)
   GetExitCodeProcess(s.hProcess,&code);
  CloseHandle(s.hProcess);
 }
 CoUninitialize();
 LocalFree(argv);
 return code==0?0:1;
}
