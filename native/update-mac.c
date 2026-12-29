// Both directories must exist on the same volume. Keep the old bundle intact.
#include <stdio.h>
#include <sys/stat.h>
#include <unistd.h>
int main(int argc,char **argv){
 struct stat current,staged;
 if(argc!=3||lstat(argv[1],&current)||lstat(argv[2],&staged))return 2;
 if(!S_ISDIR(current.st_mode)||!S_ISDIR(staged.st_mode)||current.st_dev!=staged.st_dev)return 3;
 return renamex_np(argv[1],argv[2],RENAME_SWAP)==0?0:1;
}
