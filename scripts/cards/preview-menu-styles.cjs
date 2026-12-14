// Reuse the catalog menu's rules in the dialog, preserving media/container rules.
// Build-time extraction also works when file:// stylesheets are not CSSOM-readable.
function selectors(text){
 const result=[];let start=0,depth=0,quote='';
 for(let i=0;i<text.length;i++){
  const ch=text[i];
  if(quote){if(ch==='\\')i++;else if(ch===quote)quote='';continue;}
  if(ch==='"'||ch==="'"){quote=ch;continue;}
  if(ch==='('||ch==='[')depth++;
  else if(ch===')'||ch===']')depth--;
  else if(ch===','&&!depth){result.push(text.slice(start,i));start=i+1;}
 }
 result.push(text.slice(start));return result;
}
module.exports=function previewMenuStyles(css){
 let result='',start=0,quote='',parentheses=0;
 for(let i=0;i<css.length;i++){
  const ch=css[i];
  if(quote){if(ch==='\\')i++;else if(ch===quote)quote='';continue;}
  if(ch==='/'&&css[i+1]==='*'){
   const end=css.indexOf('*/',i+2);if(end<0)break;
   css=css.slice(0,i)+css.slice(end+2);i--;continue;
  }
  if(ch==='"'||ch==="'"){quote=ch;continue;}
  if(ch==='(')parentheses++;else if(ch===')')parentheses--;
  if(ch===';'&&!parentheses){start=i+1;continue;}
  if(ch!=='{'||parentheses)continue;
  const header=css.slice(start,i).trim();let end=i+1,depth=1,bodyQuote='';
  for(;end<css.length&&depth;end++){
   const token=css[end];
   if(bodyQuote){if(token==='\\')end++;else if(token===bodyQuote)bodyQuote='';continue;}
   if(token==='"'||token==="'"){bodyQuote=token;continue;}
   if(token==='/'&&css[end+1]==='*'){const commentEnd=css.indexOf('*/',end+2);if(commentEnd<0)break;end=commentEnd+1;continue;}
   if(token==='{')depth++;else if(token==='}')depth--;
  }
  const body=css.slice(i+1,end-1);
  if(/^@(media|supports|container|layer)\b/.test(header)){
   const nested=previewMenuStyles(body);if(nested)result+=header+'{'+nested+'}\n';
  }else if(!header.startsWith('@')){
   const menu=selectors(header).filter(s=>/main#main-content/.test(s)&&/(?:#tools|\.tools|#card-filter|\.search-control|\.search-clear)/.test(s)&&! /main#main-content(?:#main-content)*:has\(/.test(s));
   if(menu.length)result+=menu.map(s=>s.replace(/\.site-page-scroll\s+/g,'').replace(/main(#main-content)+/g,m=>'#card-image-dialog'.repeat((m.match(/#main-content/g)||[]).length))).join(',')+'{'+body+'}\n';
  }
  i=end-1;start=end;
 }
 return result;
};
