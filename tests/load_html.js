// index.html now loads css/ and js/ files. jsdom runs inline code, so put those files back inline for the tests.
const fs=require('fs'),path=require('path');
module.exports=function(){
  const root=path.join(__dirname,'..');
  let h=fs.readFileSync(path.join(root,'index.html'),'utf8');
  h=h.replace(/<link rel="stylesheet" href="(css\/[^"?]+)[^"]*">/g,(m,f)=>'<style>'+fs.readFileSync(path.join(root,f),'utf8')+'</style>');
  h=h.replace(/<script src="(js\/[^"?]+)[^"]*"><\/script>/g,(m,f)=>'<script>'+fs.readFileSync(path.join(root,f),'utf8').replace(/<\/script>/gi,'<\\/script>')+'</script>');
  return h;
};
