// Command api-reference lists exported, package-level Gno functions without executing them.
package main

import (
 "bytes"
 "crypto/sha256"
 "encoding/json"
 "fmt"
 "go/ast"
 "go/format"
 "go/parser"
 "go/token"
 "os"
 "path/filepath"
 "sort"
 "strings"
)

type manifest struct {
 SourceCommit string `json:"source_commit"`
 Realm string `json:"realm"`
 Files map[string]string `json:"files"`
 Packages []manifest `json:"packages"`
}
type entry struct { Name, Signature, Context, File string; Line int }

func readFile(path string) ([]byte,error) {
 info,err:=os.Lstat(path); if err!=nil{return nil,err}
 if !info.Mode().IsRegular(){return nil,fmt.Errorf("not a regular file: %s",path)}
 return os.ReadFile(path)
}
func exports(dir string, files map[string]string) ([]entry,string,error) {
 items,err:=os.ReadDir(dir);if err!=nil{return nil,"",err}
 found:=map[string]bool{}; names:=map[string]bool{};var out []entry
 pkg:=""
 for _,item:=range items {
  name:=item.Name()
  if strings.HasSuffix(name,"_test.gno"){continue}
  if !strings.HasSuffix(name,".gno")&&name!="gnomod.toml"{continue}
  data,err:=readFile(filepath.Join(dir,name));if err!=nil{return nil,"",err}
  if files!=nil {
   want,ok:=files[name];if !ok||fmt.Sprintf("%x",sha256.Sum256(data))!=want{return nil,"",fmt.Errorf("manifest mismatch: %s",name)}
   found[name]=true
  }
  if name=="gnomod.toml"{continue}
  fs:=token.NewFileSet();f,err:=parser.ParseFile(fs,name,data,parser.SkipObjectResolution);if err!=nil{return nil,"",err}
  if pkg==""{pkg=f.Name.Name}else if pkg!=f.Name.Name{return nil,"",fmt.Errorf("mixed packages: %s",name)}
  for _,decl:=range f.Decls {
   fn,ok:=decl.(*ast.FuncDecl);if !ok||fn.Recv!=nil||!fn.Name.IsExported(){continue}
   if names[fn.Name.Name]{return nil,"",fmt.Errorf("duplicate function: %s",fn.Name.Name)};names[fn.Name.Name]=true
   var b bytes.Buffer;if err:=format.Node(&b,fs,fn.Type);err!=nil{return nil,"",err}
   signature:=fn.Name.Name+strings.TrimPrefix(b.String(),"func")
   context:="no realm parameter; review behavior"
   if len(fn.Type.Params.List)>0 { if id,ok:=fn.Type.Params.List[0].Type.(*ast.Ident);ok&&id.Name=="realm"{context="runtime realm; review actor and gates"} }
   out=append(out,entry{fn.Name.Name,strings.Join(strings.Fields(signature)," "),context,name,fs.Position(fn.Pos()).Line})
  }
 }
 for name:=range files{if !found[name]{return nil,"",fmt.Errorf("manifest file missing or unsupported: %s",name)}}
 if pkg==""||len(out)==0{return nil,"",fmt.Errorf("no exported functions: %s",dir)}
 sort.Slice(out,func(i,j int)bool{return out[i].Name<out[j].Name});return out,pkg,nil
}
func report(args []string)(string,error){
 if len(args)!=2{return "",fmt.Errorf("usage: api-reference.go PACKAGE_OR_RELEASE_DIR MANIFEST_OR_source-only")}
 dir,mode:=args[0],args[1];var m manifest;var groups []manifest
 if mode=="source-only"{groups=[]manifest{{Realm:"source-only (not verified deployed bytes)"}}}else{
  data,err:=readFile(mode);if err!=nil{return "",err};if err=json.Unmarshal(data,&m);err!=nil{return "",err}
  if m.SourceCommit==""{return "",fmt.Errorf("missing source_commit")}
  groups=m.Packages;if len(groups)==0{groups=[]manifest{m}}
 }
 var b strings.Builder
 fmt.Fprintln(&b,"# Exported function inventory\n\nSource declaration inventory only. Not a callable ABI, access-control audit, or proof of deployment.")
 if m.SourceCommit!=""{fmt.Fprintf(&b,"\nManifest source commit: %s\n",m.SourceCommit)}
 seen:=map[string]bool{}
 for _,g:=range groups{
  target:=dir
  if mode!="source-only"{
   if !strings.HasPrefix(g.Realm,"gno.land/r/")||len(g.Files)==0||seen[g.Realm]{return "",fmt.Errorf("invalid or duplicate package manifest")};seen[g.Realm]=true
   if len(m.Packages)>0{target=filepath.Join(dir,filepath.Base(g.Realm))}
   info,err:=os.Lstat(target);if err!=nil||!info.IsDir(){return "",fmt.Errorf("invalid package directory: %s",target)}
  }
  rows,pkg,err:=exports(target,g.Files);if err!=nil{return "",err}
  if mode!="source-only"&&pkg!=filepath.Base(g.Realm){return "",fmt.Errorf("package name does not match manifest: %s",pkg)}
  fmt.Fprintf(&b,"\n## %s\n\nPackage: %s · %d exported functions\n\n| Function signature | Context | Assembled source |\n| --- | --- | --- |\n",g.Realm,pkg,len(rows))
  for _,r:=range rows{sig:=strings.ReplaceAll(r.Signature,"|","\\|");fmt.Fprintf(&b,"| `%s` | %s | `%s:%d` |\n",sig,r.Context,r.File,r.Line)}
 }
 return b.String(),nil
}
// SourceInventory scans files separately because source modules are assembled
// into different packages. The key is repository-relative file plus function.
func sourceInventory(root string) (map[string]map[string]string,error) {
 out:=map[string]map[string]string{}
 base:=filepath.Join(root,"contracts","gno")
 err:=filepath.WalkDir(base,func(path string,d os.DirEntry,err error)error{
  if err!=nil{return err}
  if d.IsDir(){if path==filepath.Join(base,"legacy"){return filepath.SkipDir};return nil}
  if !strings.HasSuffix(path,".gno")||strings.HasSuffix(path,"_test.gno"){return nil}
  data,err:=readFile(path);if err!=nil{return err}
  fs:=token.NewFileSet();f,err:=parser.ParseFile(fs,path,data,parser.SkipObjectResolution);if err!=nil{return err}
  rel,err:=filepath.Rel(root,path);if err!=nil{return err}
  key:=filepath.ToSlash(rel);rows:=map[string]string{};out[key]=rows
  for _,decl:=range f.Decls{
   fn,ok:=decl.(*ast.FuncDecl);if !ok||fn.Recv!=nil||!fn.Name.IsExported(){continue}
   name:=fn.Name.Name
   if _,exists:=rows[name];exists{return fmt.Errorf("duplicate function: %s:%s",key,name)}
   var b bytes.Buffer;if err:=format.Node(&b,fs,fn.Type);err!=nil{return err}
   rows[name]=name+strings.TrimPrefix(b.String(),"func")
  }
  return nil
 })
 if err==nil&&len(out)==0{err=fmt.Errorf("empty source inventory")}
 return out,err
}
func main(){
 if len(os.Args)==3&&os.Args[1]=="source-json"{
  rows,err:=sourceInventory(os.Args[2]);if err==nil{err=json.NewEncoder(os.Stdout).Encode(rows)}
  if err!=nil{fmt.Fprintln(os.Stderr,err);os.Exit(1)};return
 }
 s,err:=report(os.Args[1:]);if err!=nil{fmt.Fprintln(os.Stderr,err);os.Exit(1)};fmt.Print(s)
}

