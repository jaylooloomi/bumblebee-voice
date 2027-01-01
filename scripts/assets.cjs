// Map original names and web-root-relative paths to files independently of cwd.
const fs=require('node:fs')
const path=require('node:path')
const files=require('./paths.json')
const web=path.resolve(__dirname,'../web')
const urls=new Set(Object.values(files))
function url(name){
  const key=name.split('?')[0]
  if(urls.has(key))return key
  if(Object.hasOwn(files,key))return files[key]
  throw Error('Unknown web asset: '+name)
}
function read(name,encoding){
  return fs.readFileSync(path.join(web,url(name)),encoding)
}
// Set BEE_OUTPUT_DIR to render into a temporary web tree for comparisons.
function write(name,data){
  const file=path.join(process.env.BEE_OUTPUT_DIR||web,url(name))
  fs.mkdirSync(path.dirname(file),{recursive:true})
  fs.writeFileSync(file,data)
}
module.exports={url,read,write}
